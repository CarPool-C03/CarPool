const request = require('supertest');
const { creaApp } = require('../../src/app');
const PersistenzaService = require('../../src/subsystems/persistenza/PersistenzaService');
const {
  aggiungiAccount,
  creaContesto,
  fissaOrologio,
  pulisciContesto,
  ripristinaOrologio,
} = require('../viaggi/fixture');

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
  const [richiesta] = await PersistenzaService.query(
    `INSERT INTO "RichiestaPrenotazione" (stato, "passeggeroId", "viaggioId")
     VALUES ($1, $2, $3) RETURNING id`,
    [stato, passeggeroId, viaggioId],
  );
  return richiesta.id;
}

describe('Azioni su un viaggio scaduto non ancora concluso', () => {
  let contesto;

  beforeEach(async () => {
    fissaOrologio();
    contesto = await creaContesto();
  });

  afterEach(async () => {
    await pulisciContesto(contesto);
    ripristinaOrologio();
  });

  afterAll(async () => {
    await PersistenzaService.chiudi();
  });

  test('Richieste del passeggero: una richiesta accettata di un viaggio scaduto risulta Completata', async () => {
    const passeggero = await aggiungiAccount(contesto);
    const viaggioId = await creaViaggioScaduto(contesto);
    await creaRichiesta(viaggioId, passeggero.membroId);

    const risposta = await request(creaApp())
      .get('/api/richieste/mie')
      .set('Cookie', passeggero.cookie);

    expect(risposta.status).toBe(200);
    expect(risposta.body.richieste).toEqual([
      expect.objectContaining({ stato: 'Completata' }),
    ]);
  });

  test('Annullamento: rifiuta con 409 VIAGGIO_CONCLUSO una richiesta di un viaggio scaduto non ancora concluso', async () => {
    const passeggero = await aggiungiAccount(contesto);
    const viaggioId = await creaViaggioScaduto(contesto);
    const richiestaId = await creaRichiesta(viaggioId, passeggero.membroId, 'InAttesa');

    const risposta = await request(creaApp())
      .post(`/api/richieste/${richiestaId}/annulla`)
      .set('Cookie', passeggero.cookie);

    expect(risposta.status).toBe(409);
    expect(risposta.body.errore.codice).toBe('VIAGGIO_CONCLUSO');
  });

  test('Accettazione: rifiuta con 409 VIAGGIO_NON_ATTIVO una richiesta di un viaggio scaduto non ancora concluso', async () => {
    const passeggero = await aggiungiAccount(contesto);
    const viaggioId = await creaViaggioScaduto(contesto);
    const richiestaId = await creaRichiesta(viaggioId, passeggero.membroId, 'InAttesa');

    const risposta = await request(creaApp())
      .post(`/api/richieste/${richiestaId}/accetta`)
      .set('Cookie', contesto.cookie);

    expect(risposta.status).toBe(409);
    expect(risposta.body.errore.codice).toBe('VIAGGIO_NON_ATTIVO');
  });
});
