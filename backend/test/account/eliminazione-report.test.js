const {
  creaContestoReport,
  creaRichiesteCompletate,
  creaViaggio,
  fissaOrologio,
  pulisciContesto,
  report,
  ripristinaOrologio,
} = require('../report/fixture');
const { eliminaConCookie, login } = require('./fixture');

const DATASET_D = [
  { partenza: '2026-10-05T08:00:00+02:00', postiOfferti: 4, completate: 2 },
  { partenza: '2026-10-12T08:00:00+02:00', postiOfferti: 3, completate: 1 },
  { partenza: '2026-10-19T08:00:00+02:00', postiOfferti: 2, completate: 0 },
  { partenza: '2026-09-15T08:00:00+02:00', postiOfferti: 3, completate: 0 },
  { partenza: '2026-10-10T08:00:00+02:00', postiOfferti: 3, completate: 0, altraSede: true },
  { partenza: '2026-12-01T07:00:00+01:00', postiOfferti: 3, completate: 1 },
];

describe('Eliminazione account - report PSCL', () => {
  let contesto;

  beforeEach(async () => {
    fissaOrologio();
    contesto = await creaContestoReport();
  });

  afterEach(async () => {
    if (contesto) await pulisciContesto(contesto);
    contesto = null;
    ripristinaOrologio();
  });

  test('TC_AUTH_07.07 - Eliminazione: il report PSCL di un periodo passato non cambia', async () => {
    for (const viaggio of DATASET_D) {
      const viaggioId = await creaViaggio(contesto, {
        sede: viaggio.altraSede ? contesto.sedeBaronissi : contesto.sedeFisciano,
        partenza: viaggio.partenza,
        postiOfferti: viaggio.postiOfferti,
      });
      if (viaggio.completate) {
        await creaRichiesteCompletate(contesto, viaggioId, viaggio.completate);
      }
    }

    const prima = await report(contesto, contesto.sedeFisciano.id, '2026-10-01', '2026-10-31');
    const risposta = await eliminaConCookie(await login(contesto.conducente));
    const dopo = await report(contesto, contesto.sedeFisciano.id, '2026-10-01', '2026-10-31');

    expect(prima.status).toBe(200);
    expect(prima.body.totali).toEqual({
      viaggiCondivisi: 3,
      postiOfferti: 9,
      passeggeriTrasportati: 3,
    });
    expect(risposta.status).toBe(204);
    expect(dopo.status).toBe(200);
    expect(dopo.body.totali).toEqual(prima.body.totali);
    expect(dopo.body).toEqual(prima.body);
  });
});
