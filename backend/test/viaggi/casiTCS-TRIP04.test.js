// Casi di test di UC_TRIP_04 senza un test dedicato (docs/test/cp_UC_TRIP_04.md): .08, .10, .11.
const request = require('supertest');
const { creaApp } = require('../../src/app');
const PersistenzaService = require('../../src/subsystems/persistenza/PersistenzaService');
const NotificaService = require('../../src/subsystems/notifiche/NotificaService');
const {
  aggiungiAccount,
  allineaOrganizzazione,
  creaContesto,
  datiViaggio,
  fissaOrologio,
  pubblica,
  pulisciContesto,
  ripristinaOrologio,
} = require('./fixture');

describe('UC_TRIP_04 - casi TCS', () => {
  let contesto;

  beforeEach(async () => {
    fissaOrologio();
    contesto = await creaContesto({ veicolo: true });
    jest.spyOn(NotificaService, 'inviaNotificaCancellazione').mockReturnValue(true);
    jest.spyOn(NotificaService, 'inviaNotificaModifica').mockReturnValue(true);
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await pulisciContesto(contesto);
    ripristinaOrologio();
  });

  async function richiesta(viaggioId, stato) {
    const passeggero = await aggiungiAccount(contesto);
    await allineaOrganizzazione(passeggero, contesto.conducente.organizzazioneId);
    const [riga] = await PersistenzaService.query(
      `INSERT INTO "RichiestaPrenotazione" (stato, "passeggeroId", "viaggioId")
       VALUES ($1, $2, $3) RETURNING id`,
      [stato, passeggero.membroId, viaggioId],
    );
    return riga.id;
  }

  const statoViaggio = async (id) =>
    (await PersistenzaService.query('SELECT stato, "puntoPartenza", "postiOfferti" FROM "Viaggio" WHERE id = $1', [id]))[0];
  const statiRichieste = async (id) =>
    (await PersistenzaService.query('SELECT stato FROM "RichiestaPrenotazione" WHERE "viaggioId" = $1 ORDER BY id', [id]))
      .map((r) => r.stato);

  test('TC_TRIP_04.08 - Modifica: dati non validi, 400 sul campo e nessun dato aggiornato', async () => {
    const creata = await pubblica(contesto, datiViaggio(contesto.sede.id));
    const prima = await statoViaggio(creata.body.id);
    const casi = [
      [{ dataOraPartenza: '2026-11-30T08:00:00+01:00' }, 'dataOraPartenza'],
      [{ postiOfferti: 99 }, 'postiOfferti'],
      [{ puntoPartenza: '' }, 'puntoPartenza'],
    ];
    for (const [modifica, campo] of casi) {
      const risposta = await request(creaApp())
        .put(`/api/viaggi/${creata.body.id}`)
        .set('Cookie', contesto.cookie)
        .send(datiViaggio(contesto.sede.id, { ...modifica, puntoPartenza: modifica.puntoPartenza ?? 'Nuova partenza' }));
      expect(risposta.status).toBe(400);
      expect(risposta.body.errori).toEqual(expect.arrayContaining([expect.objectContaining({ campo })]));
    }
    expect(await statoViaggio(creata.body.id)).toEqual(prima);
  });

  test('TC_TRIP_04.10 - Cancellazione senza richieste annullabili: le altre restano invariate', async () => {
    const creata = await pubblica(contesto, datiViaggio(contesto.sede.id));
    await richiesta(creata.body.id, 'Rifiutata');
    await richiesta(creata.body.id, 'Annullata');
    const risposta = await request(creaApp())
      .delete(`/api/viaggi/${creata.body.id}`)
      .set('Cookie', contesto.cookie);
    expect(risposta.status).toBe(204);
    expect((await statoViaggio(creata.body.id)).stato).toBe('Cancellato');
    expect(await statiRichieste(creata.body.id)).toEqual(['Rifiutata', 'Annullata']);
    expect(NotificaService.inviaNotificaCancellazione).not.toHaveBeenCalled();
  });

  test.each(['Concluso', 'Cancellato'])(
    'TC_TRIP_04.11 - Cancellazione di un viaggio %s: 409 VIAGGIO_NON_ATTIVO, stati invariati',
    async (stato) => {
      const creata = await pubblica(contesto, datiViaggio(contesto.sede.id));
      await PersistenzaService.query('UPDATE "Viaggio" SET stato = $1 WHERE id = $2', [stato, creata.body.id]);
      const accettata = stato === 'Concluso' ? 'Completata' : 'Annullata';
      await richiesta(creata.body.id, accettata);
      const risposta = await request(creaApp())
        .delete(`/api/viaggi/${creata.body.id}`)
        .set('Cookie', contesto.cookie);
      expect(risposta.status).toBe(409);
      expect(risposta.body.errore.codice).toBe('VIAGGIO_NON_ATTIVO');
      expect((await statoViaggio(creata.body.id)).stato).toBe(stato);
      expect(await statiRichieste(creata.body.id)).toEqual([accettata]);
    },
  );
});
