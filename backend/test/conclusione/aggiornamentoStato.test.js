jest.mock('node-cron', () => ({ schedule: jest.fn() }));

const PersistenzaService = require('../../src/subsystems/persistenza/PersistenzaService');
const ViaggioPrenotazioneService = require('../../src/subsystems/viaggiPrenotazioni/ViaggioPrenotazioneService');
const ComunitaService = require('../../src/subsystems/valutazioniMessaggi/ComunitaService');
const ValutaPartecipanteControl = require('../../src/subsystems/valutazioniMessaggi/ValutaPartecipanteControl');
const ReportService = require('../../src/subsystems/reportistica/ReportService');
const creaOperazioniConclusioneViaggi = require('../../src/subsystems/persistenza/OperazioniConclusioneViaggi');
const {
  aggiungiAccount,
  creaContesto,
  fissaOrologio,
  pulisciContesto,
  ripristinaOrologio,
} = require('../viaggi/fixture');

const ISTANTE = '2026-12-01T10:00:00+01:00';
const PARTENZA_SCADUTA = '2026-12-01T06:00:00+01:00';

async function creaViaggioScaduto(contesto) {
  const [viaggio] = await PersistenzaService.query(
    `INSERT INTO "Viaggio"
       ("dataOraPartenza", "puntoPartenza", "postiOfferti", stato, "conducenteId", "sedeId")
     VALUES ($1, 'Salerno', 2, 'Attivo', $2, $3) RETURNING id`,
    [PARTENZA_SCADUTA, contesto.conducente.membroId, contesto.sede.id],
  );
  return viaggio.id;
}

async function creaRichiesta(viaggioId, passeggeroId, stato = 'Accettata') {
  await PersistenzaService.query(
    `INSERT INTO "RichiestaPrenotazione" (stato, "passeggeroId", "viaggioId")
     VALUES ($1, $2, $3)`,
    [stato, passeggeroId, viaggioId],
  );
}

describe('Conclusione prima delle operazioni', () => {
  let contesto;

  beforeEach(async () => {
    fissaOrologio();
    contesto = await creaContesto();
  });

  afterEach(async () => {
    try {
      const membriId = contesto?.account.map(({ membroId }) => membroId).filter(Boolean) ?? [];
      if (membriId.length) {
        await PersistenzaService.query(
          `DELETE FROM "Valutazione" val
           USING "Viaggio" v
           WHERE val."viaggioId" = v.id
             AND v."conducenteId" = ANY($1::integer[])`,
          [membriId],
        );
      }
      await pulisciContesto(contesto);
    } finally {
      ripristinaOrologio();
    }
  });

  afterAll(async () => {
    await PersistenzaService.chiudi();
  });

  test('Conclusione automatica: l’ordine è lock, viaggi, richieste', async () => {
    const query = jest.fn()
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: 1 }])
      .mockResolvedValueOnce([]);
    const operazioni = creaOperazioniConclusioneViaggi({
      transazione: async (fn) => fn({ query }),
    });

    await operazioni.concludiViaggiScaduti(new Date(ISTANTE));

    expect(query.mock.calls[0][0]).toContain('pg_advisory_xact_lock');
    expect(query.mock.calls[1][0]).toContain('UPDATE "Viaggio"');
    expect(query.mock.calls[2][0]).toContain('UPDATE "RichiestaPrenotazione"');
  });

  test('Conclusione automatica: due esecuzioni concorrenti non completano due volte le stesse richieste', async () => {
    const viaggioId = await creaViaggioScaduto(contesto);
    const passeggero = await aggiungiAccount(contesto);
    await creaRichiesta(viaggioId, passeggero.membroId);

    const risultati = await Promise.all([
      ViaggioPrenotazioneService.concludiViaggiScaduti(new Date(ISTANTE)),
      ViaggioPrenotazioneService.concludiViaggiScaduti(new Date(ISTANTE)),
    ]);

    expect(risultati.sort()).toEqual([0, 1]);
    const richieste = await PersistenzaService.query(
      'SELECT stato FROM "RichiestaPrenotazione" WHERE "viaggioId" = $1',
      [viaggioId],
    );
    expect(richieste).toEqual([{ stato: 'Completata' }]);
  });

  test('Viaggi del conducente: mostra come Concluso un viaggio scaduto non ancora elaborato', async () => {
    const viaggioId = await creaViaggioScaduto(contesto);

    const viaggi = await ViaggioPrenotazioneService.viaggiDelConducente(
      contesto.conducente.membroId,
    );

    expect(viaggi.conclusi.find(({ id }) => id === viaggioId)?.stato).toBe('Concluso');
  });

  test('Valutazioni: un viaggio scaduto compare tra quelle da fare', async () => {
    const viaggioId = await creaViaggioScaduto(contesto);
    const passeggero = await aggiungiAccount(contesto);
    await creaRichiesta(viaggioId, passeggero.membroId);

    const daFare = await ComunitaService.valutazioniDaFare(passeggero.membroId);

    expect(daFare).toEqual([
      expect.objectContaining({
        viaggio: expect.objectContaining({ id: viaggioId }),
        persone: [expect.objectContaining({ membroId: contesto.conducente.membroId })],
      }),
    ]);
  });

  test('Valutazioni: registra una valutazione su un viaggio scaduto appena concluso', async () => {
    const viaggioId = await creaViaggioScaduto(contesto);
    const passeggero = await aggiungiAccount(contesto);
    await creaRichiesta(viaggioId, passeggero.membroId);

    const valutazione = await ValutaPartecipanteControl.registraValutazione(
      passeggero.membroId,
      viaggioId,
      { valutatoId: contesto.conducente.membroId, punteggio: 5 },
    );

    expect(valutazione).toEqual(expect.objectContaining({ punteggio: 5 }));
  });

  test('Report: include un viaggio scaduto appena concluso', async () => {
    const viaggioId = await creaViaggioScaduto(contesto);
    const passeggero = await aggiungiAccount(contesto);
    await creaRichiesta(viaggioId, passeggero.membroId);

    const report = await ReportService.generaReport(
      contesto.conducente.membroId,
      String(contesto.sede.id),
      '2026-11-01',
      '2026-12-01',
    );

    expect(report.totali).toEqual({
      viaggiCondivisi: 1,
      postiOfferti: 2,
      passeggeriTrasportati: 1,
    });
  });
});
