const request = require('supertest');
const { creaApp } = require('../../src/app');
const PersistenzaService = require('../../src/subsystems/persistenza/PersistenzaService');
const {
  creaContesto,
  creaRichiesta,
  creaViaggio,
  fissaOrologio,
  pulisciContesto,
  ripristinaOrologio,
} = require('./fixture');

describe('Richieste di prenotazione: consultazione', () => {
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

  test('TC_TRIP_03.06 - Le mie richieste: quattro richieste ordinate per partenza decrescente', async () => {
    const viaggioV1 = await creaViaggio(contesto, {
      dataOraPartenza: '2026-12-03T08:00:00+01:00',
    });
    const viaggioV2 = await creaViaggio(contesto, {
      dataOraPartenza: '2026-12-05T08:00:00+01:00',
    });
    const viaggioV3 = await creaViaggio(contesto, {
      dataOraPartenza: '2026-11-28T08:00:00+01:00',
      stato: 'Concluso',
    });
    const viaggioV4 = await creaViaggio(contesto, {
      dataOraPartenza: '2026-11-20T08:00:00+01:00',
      stato: 'Concluso',
    });
    await creaRichiesta(viaggioV1, contesto.passeggero.membroId, 'InAttesa');
    await creaRichiesta(viaggioV2, contesto.passeggero.membroId, 'Accettata');
    await creaRichiesta(viaggioV3, contesto.passeggero.membroId, 'Rifiutata');
    await creaRichiesta(viaggioV4, contesto.passeggero.membroId, 'Completata');

    const risposta = await request(creaApp())
      .get('/api/richieste/mie')
      .set('Cookie', contesto.cookie);

    expect(risposta.status).toBe(200);
    expect(risposta.body.richieste).toHaveLength(4);
    const attese = [
      { id: viaggioV2, stato: 'Accettata', partenza: '2026-12-05T07:00:00.000Z' },
      { id: viaggioV1, stato: 'InAttesa', partenza: '2026-12-03T07:00:00.000Z' },
      { id: viaggioV3, stato: 'Rifiutata', partenza: '2026-11-28T07:00:00.000Z' },
      { id: viaggioV4, stato: 'Completata', partenza: '2026-11-20T07:00:00.000Z' },
    ];
    attese.forEach((attesa, indice) => {
      const richiesta = risposta.body.richieste[indice];
      expect(richiesta.stato).toBe(attesa.stato);
      expect(richiesta.viaggio.id).toBe(attesa.id);
      expect(new Date(richiesta.viaggio.dataOraPartenza).toISOString())
        .toBe(attesa.partenza);
      expect(richiesta.viaggio).toMatchObject({
        puntoPartenza: 'Salerno, Piazza della Concordia',
        sede: { id: contesto.sede.id, nome: contesto.sede.nome },
        conducente: { id: contesto.conducente.membroId },
      });
    });
  });
});
