const request = require('supertest');
const { creaApp } = require('../../src/app');
const PersistenzaService = require('../../src/subsystems/persistenza/PersistenzaService');
const RicercaViaggi = require('../../src/subsystems/viaggiPrenotazioni/ricerca/RicercaViaggi');
const RicercaPerSede = require('../../src/subsystems/viaggiPrenotazioni/ricerca/RicercaPerSede');
const RicercaDisponibili = require('../../src/subsystems/viaggiPrenotazioni/ricerca/RicercaDisponibili');
const {
  aggiungiAccount,
  aggiungiSede,
  creaContestoRicerca,
  creaRichiesta,
  creaViaggio,
  fissaOrologio,
  pulisciContesto,
  ripristinaOrologio,
} = require('../ricerca/fixture');

function disponibili(contesto, pagina) {
  return request(creaApp())
    .get('/api/viaggi/disponibili')
    .query(pagina === undefined ? {} : { pagina })
    .set('Cookie', contesto.cookie);
}

describe('GET /api/viaggi/disponibili', () => {
  let contesto;

  beforeEach(async () => {
    fissaOrologio();
    contesto = await creaContestoRicerca();
  });

  afterEach(async () => {
    await pulisciContesto(contesto);
    ripristinaOrologio();
  });

  afterAll(async () => {
    await PersistenzaService.chiudi();
  });

  test('Viaggi disponibili: restituisce al massimo 10 viaggi per pagina ordinati per partenza', async () => {
    const ids = [];
    for (let indice = 0; indice < 12; indice += 1) {
      ids.push(await creaViaggio(contesto, {
        dataOraPartenza: `2026-12-03T08:${String(indice).padStart(2, '0')}:00+01:00`,
      }));
    }

    const risposta = await disponibili(contesto);

    expect(risposta.status).toBe(200);
    expect(risposta.body).toMatchObject({ pagina: 1, dimensionePagina: 10, totale: 12 });
    expect(risposta.body.viaggi).toHaveLength(10);
    expect(risposta.body.viaggi.map(({ id }) => id)).toEqual(ids.slice(0, 10));
  });

  test('Viaggi disponibili: esclude viaggi propri, non attivi, passati, senza posti o di un\'altra organizzazione', async () => {
    const valido = await creaViaggio(contesto);
    await creaViaggio(contesto, { conducenteId: contesto.passeggero.membroId });
    await creaViaggio(contesto, { stato: 'Concluso' });
    await creaViaggio(contesto, { dataOraPartenza: '2026-11-30T08:00:00+01:00' });
    const pieno = await creaViaggio(contesto, { postiOfferti: 1 });
    const altroPasseggero = await aggiungiAccount(contesto);
    await creaRichiesta(pieno, altroPasseggero.membroId);
    const altroAccount = await aggiungiAccount(contesto);
    const sedeEsterna = await aggiungiSede(contesto, altroAccount.organizzazioneId, 'Sede esterna');
    await creaViaggio(contesto, { sedeId: sedeEsterna.id });

    const risposta = await disponibili(contesto);

    expect(risposta.status).toBe(200);
    expect(risposta.body.viaggi.map(({ id }) => id)).toEqual([valido]);
    expect(risposta.body.totale).toBe(1);
  });

  test('Viaggi disponibili: la seconda pagina parte dall\'undicesimo viaggio e il totale è corretto', async () => {
    const ids = [];
    for (let indice = 0; indice < 12; indice += 1) {
      ids.push(await creaViaggio(contesto, {
        dataOraPartenza: `2026-12-03T09:${String(indice).padStart(2, '0')}:00+01:00`,
      }));
    }

    const seconda = await disponibili(contesto, 2);

    expect(seconda.status).toBe(200);
    expect(seconda.body).toMatchObject({ pagina: 2, dimensionePagina: 10, totale: 12 });
    expect(seconda.body.viaggi.map(({ id }) => id)).toEqual(ids.slice(10));
  });

  test('Viaggi disponibili: rifiuta una pagina non valida con 400 sul campo pagina', async () => {
    const risposta = await disponibili(contesto, 0);

    expect(risposta.status).toBe(400);
    expect(risposta.body.errori).toContainEqual(
      expect.objectContaining({ campo: 'pagina', messaggio: 'Pagina non valida' }),
    );
  });

  test('Viaggi disponibili: senza sessione risponde 401', async () => {
    const risposta = await request(creaApp()).get('/api/viaggi/disponibili');

    expect(risposta.status).toBe(401);
  });

  test('RicercaDisponibili: costruisce il filtro con pagina 1 se il parametro manca', () => {
    const criterio = new RicercaDisponibili({ organizzazioneId: 7 });

    expect(criterio.costruisciFiltro()).toEqual({
      tipo: 'disponibili',
      organizzazioneId: 7,
      pagina: 1,
      dimensionePagina: 10,
    });
  });

  test('RicercaViaggi: con il criterio RicercaPerSede usa ancora cercaViaggi', async () => {
    const cerca = jest.spyOn(PersistenzaService, 'cercaViaggi').mockResolvedValue([]);
    const criterio = new RicercaPerSede({
      zona: 'Salerno',
      sedeId: '1',
      data: '2026-12-03',
      orarioMinimo: '08:00',
    });

    const risultato = await RicercaViaggi.cerca(criterio, 5);

    expect(risultato).toEqual([]);
    expect(cerca).toHaveBeenCalledWith(criterio.costruisciFiltro(), 5);
    cerca.mockRestore();
  });
});
