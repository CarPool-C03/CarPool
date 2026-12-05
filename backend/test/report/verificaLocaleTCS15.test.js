const { creaContestoReport, creaRichiesteCompletate, creaViaggio, fissaOrologio,
  pulisciContesto, report, ripristinaOrologio } = require('./fixture');

test.each([
  ['2026-12-01', '2026-11-30'],
  ['2026-12-05', '2026-12-01'],
  ['2027-01-01', '2026-12-31'],
])('TC_SYS.15 locale: aggregazione, anonimato e intervallo valido %s da %s', async (al, dal) => {
  fissaOrologio();
  jest.setSystemTime(new Date(al + 'T12:00:00+01:00'));
  const contesto = await creaContestoReport();
  try {
    const id = contesto.sedeFisciano.id;
    const prima = await report(contesto, id, dal, al);
    expect(prima.status).toBe(200);
    expect(prima.body.totali).toEqual({ viaggiCondivisi: 0, postiOfferti: 0, passeggeriTrasportati: 0 });
    const viaggio = await creaViaggio(contesto, { partenza: al + 'T08:00:00+01:00', postiOfferti: 2 });
    await creaRichiesteCompletate(contesto, viaggio, 1);
    const dopo = await report(contesto, id, dal, al);
    expect(dopo.status).toBe(200);
    expect(dopo.body.totali).toEqual({ viaggiCondivisi: 1, postiOfferti: 2, passeggeriTrasportati: 1 });
    expect(Object.keys(dopo.body).sort()).toEqual(['al','avviso','dal','mesi','sede','totali']);
    const body = JSON.stringify(dopo.body);
    for (const { email } of contesto.accounts) expect(body).not.toContain(email);
    expect(body).not.toMatch(/"(nomeMembro|cognome|email|passeggeroId|conducenteId)"/i);
    const stessoGiorno = await report(contesto, id, al, al);
    expect(stessoGiorno.status).toBe(400);
  } finally {
    await pulisciContesto(contesto);
    ripristinaOrologio();
  }
});
