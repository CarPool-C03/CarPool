const PersistenzaService = require('../../src/subsystems/persistenza/PersistenzaService');
const {
  creaContestoReport,
  creaViaggio,
  fissaOrologio,
  pulisciContesto,
  report,
  ripristinaOrologio,
} = require('./fixture');

describe('Report PSCL: confini del periodo', () => {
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

  afterAll(async () => {
    await PersistenzaService.chiudi();
  });

  test('Report PSCL: conta un viaggio partito alle 00:30 ora di Roma del primo giorno del periodo', async () => {
    await creaViaggio(contesto, {
      partenza: '2026-11-01T00:30:00+01:00',
      postiOfferti: 3,
    });

    const risposta = await report(
      contesto,
      contesto.sedeFisciano.id,
      '2026-11-01',
      '2026-11-30',
    );

    expect(risposta.status).toBe(200);
    expect(risposta.body.totali.viaggiCondivisi).toBe(1);
  });

  test('Report PSCL: conta un viaggio partito alle 23:30 ora di Roma dell\'ultimo giorno del periodo', async () => {
    await creaViaggio(contesto, {
      partenza: '2026-11-30T23:30:00+01:00',
      postiOfferti: 3,
    });

    const risposta = await report(
      contesto,
      contesto.sedeFisciano.id,
      '2026-11-01',
      '2026-11-30',
    );

    expect(risposta.status).toBe(200);
    expect(risposta.body.totali.viaggiCondivisi).toBe(1);
  });

  test('Report PSCL: esclude un viaggio partito alle 23:30 ora di Roma del giorno prima del periodo', async () => {
    await creaViaggio(contesto, {
      partenza: '2026-10-31T23:30:00+01:00',
      postiOfferti: 3,
    });

    const risposta = await report(
      contesto,
      contesto.sedeFisciano.id,
      '2026-11-01',
      '2026-11-30',
    );

    expect(risposta.status).toBe(200);
    expect(risposta.body.totali.viaggiCondivisi).toBe(0);
  });

  test("Report PSCL: con l'ora legale conta un viaggio partito alle 01:30 del primo giorno", async () => {
    await creaViaggio(contesto, {
      partenza: '2026-06-01T01:30:00+02:00',
      postiOfferti: 3,
    });

    const risposta = await report(
      contesto,
      contesto.sedeFisciano.id,
      '2026-06-01',
      '2026-06-30',
    );

    expect(risposta.status).toBe(200);
    expect(risposta.body.totali.viaggiCondivisi).toBe(1);
  });
});
