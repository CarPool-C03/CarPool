const request = require('supertest');
const { creaApp } = require('../../src/app');
const PersistenzaService = require('../../src/subsystems/persistenza/PersistenzaService');
const {
  aggiungiPasseggero,
  creaContesto,
  creaRichiesta,
  creaViaggio,
  fissaOrologio,
  pulisciContesto,
  ripristinaOrologio,
} = require('./fixture');

describe('Richieste di prenotazione: creazione', () => {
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

  test('TC_TRIP_03.01 - Richiesta: crea una richiesta In attesa', async () => {
    const viaggioId = await creaViaggio(contesto);
    const risposta = await request(creaApp())
      .post(`/api/viaggi/${viaggioId}/richieste`)
      .set('Cookie', contesto.cookie);

    expect(risposta.status).toBe(201);
    expect(risposta.body).toMatchObject({
      stato: 'InAttesa',
      viaggio: { id: viaggioId, stato: 'Attivo' },
    });
    const viaggio = await request(creaApp())
      .get(`/api/viaggi/${viaggioId}`)
      .set('Cookie', contesto.cookie);
    expect(viaggio.body.postiDisponibili).toBe(3);
  });

  test('TC_TRIP_03.02 - Richiesta: accettata in attesa anche senza posti disponibili', async () => {
    const viaggioId = await creaViaggio(contesto, { postiOfferti: 3 });
    const primo = await aggiungiPasseggero(contesto);
    const secondo = await aggiungiPasseggero(contesto);
    for (const passeggeroId of [
      contesto.altroPasseggero.membroId,
      primo.membroId,
      secondo.membroId,
    ]) {
      await creaRichiesta(viaggioId, passeggeroId, 'Accettata');
    }
    const risposta = await request(creaApp())
      .post(`/api/viaggi/${viaggioId}/richieste`)
      .set('Cookie', contesto.cookie);

    expect(risposta.status).toBe(201);
    expect(risposta.body.stato).toBe('InAttesa');
    const viaggio = await request(creaApp())
      .get(`/api/viaggi/${viaggioId}`)
      .set('Cookie', contesto.cookie);
    expect(viaggio.body.postiDisponibili).toBe(0);
  });

  test('TC_TRIP_03.03 - Richiesta: rifiutata sul proprio viaggio', async () => {
    const viaggioId = await creaViaggio(contesto);
    const risposta = await request(creaApp())
      .post(`/api/viaggi/${viaggioId}/richieste`)
      .set('Cookie', contesto.cookieConducente);

    expect(risposta.status).toBe(409);
    expect(risposta.body.errore.codice).toBe('VIAGGIO_PROPRIO');
    const [conteggio] = await PersistenzaService.query(
      'SELECT COUNT(*)::int AS totale FROM "RichiestaPrenotazione" WHERE "viaggioId" = $1',
      [viaggioId],
    );
    expect(conteggio.totale).toBe(0);
  });

  test('TC_TRIP_03.04 - Richiesta: rifiutata per un viaggio non Attivo', async () => {
    for (const stato of ['Cancellato', 'Concluso']) {
      const viaggioId = await creaViaggio(contesto, { stato });
      const risposta = await request(creaApp())
        .post(`/api/viaggi/${viaggioId}/richieste`)
        .set('Cookie', contesto.cookie);
      expect(risposta.status).toBe(409);
      expect(risposta.body.errore.codice).toBe('VIAGGIO_NON_ATTIVO');
      const [conteggio] = await PersistenzaService.query(
        'SELECT COUNT(*)::int AS totale FROM "RichiestaPrenotazione" WHERE "viaggioId" = $1',
        [viaggioId],
      );
      expect(conteggio.totale).toBe(0);
    }
  });

  test('TC_TRIP_03.05 - Richiesta: una seconda richiesta attiva per lo stesso viaggio è rifiutata', async () => {
    for (const stato of ['InAttesa', 'Accettata']) {
      const viaggioId = await creaViaggio(contesto);
      await creaRichiesta(viaggioId, contesto.passeggero.membroId, stato);
      const risposta = await request(creaApp())
        .post(`/api/viaggi/${viaggioId}/richieste`)
        .set('Cookie', contesto.cookie);
      expect(risposta.status).toBe(409);
      expect(risposta.body.errore.codice).toBe('RICHIESTA_GIA_PRESENTE');
      const [conteggio] = await PersistenzaService.query(
        `SELECT COUNT(*)::int AS totale
         FROM "RichiestaPrenotazione"
         WHERE "viaggioId" = $1 AND "passeggeroId" = $2`,
        [viaggioId, contesto.passeggero.membroId],
      );
      expect(conteggio.totale).toBe(1);
    }
  });

  test('Dettaglio viaggio: mostra il viaggio ai membri della stessa organizzazione', async () => {
    const viaggioId = await creaViaggio(contesto, { postiOfferti: 2 });
    const risposta = await request(creaApp())
      .get(`/api/viaggi/${viaggioId}`)
      .set('Cookie', contesto.cookie);

    expect(risposta.status).toBe(200);
    expect(risposta.body).toMatchObject({
      id: viaggioId,
      postiOfferti: 2,
      postiDisponibili: 2,
      conducente: { id: contesto.conducente.membroId },
    });
  });

  test('Dettaglio: sottrae i posti delle sole richieste Accettata', async () => {
    const viaggioId = await creaViaggio(contesto, { postiOfferti: 2 });
    await creaRichiesta(
      viaggioId,
      contesto.altroPasseggero.membroId,
      'Accettata',
    );
    await creaRichiesta(viaggioId, contesto.passeggero.membroId, 'InAttesa');

    const risposta = await request(creaApp())
      .get(`/api/viaggi/${viaggioId}`)
      .set('Cookie', contesto.cookie);

    expect(risposta.status).toBe(200);
    expect(risposta.body.dataOraPartenza).toMatch(
      /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/,
    );
    expect(new Date(risposta.body.dataOraPartenza).toISOString())
      .toBe('2026-12-03T07:00:00.000Z');
    expect(risposta.body).toMatchObject({
      id: viaggioId,
      puntoPartenza: 'Salerno, Piazza della Concordia',
      sede: { id: contesto.sede.id, nome: contesto.sede.nome },
      postiOfferti: 2,
      postiDisponibili: 1,
      contributoIndicativoEuro: null,
      stato: 'Attivo',
      conducente: { id: contesto.conducente.membroId },
    });
  });
});
