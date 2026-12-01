const request = require('supertest');
const { creaApp } = require('../../src/app');
const PersistenzaService = require('../../src/subsystems/persistenza/PersistenzaService');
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

describe('I miei viaggi', () => {
  let contesto;

  beforeEach(async () => {
    fissaOrologio();
    contesto = await creaContesto({ veicolo: true });
  });

  afterEach(async () => {
    await pulisciContesto(contesto);
    ripristinaOrologio();
  });

  test('TC_TRIP_04.01 - I miei viaggi: restituisce viaggi attivi e conclusi con le richieste', async () => {
    const attivo = await pubblica(contesto, datiViaggio(contesto.sede.id));
    const altroAttivo = await pubblica(contesto, datiViaggio(contesto.sede.id, {
      dataOraPartenza: '2026-12-02T09:00:00+01:00',
    }));
    const concluso = await pubblica(contesto, datiViaggio(contesto.sede.id, {
      dataOraPartenza: '2026-12-04T08:00:00+01:00',
    }));
    const altroConcluso = await pubblica(contesto, datiViaggio(contesto.sede.id, {
      dataOraPartenza: '2026-12-05T08:00:00+01:00',
    }));
    await PersistenzaService.query(
      'UPDATE "Viaggio" SET stato = $1 WHERE id = ANY($2::integer[])',
      ['Concluso', [concluso.body.id, altroConcluso.body.id]],
    );
    const passeggeri = await Promise.all([
      aggiungiAccount(contesto, { nome: 'Anna' }),
      aggiungiAccount(contesto, { nome: 'Marco' }),
      aggiungiAccount(contesto),
      aggiungiAccount(contesto),
    ]);
    await Promise.all(passeggeri.map((passeggero) =>
      allineaOrganizzazione(passeggero, contesto.conducente.organizzazioneId)));
    const richieste = [
      [passeggeri[0], attivo.body.id, 'InAttesa'],
      [passeggeri[1], attivo.body.id, 'Accettata'],
      [passeggeri[2], concluso.body.id, 'Rifiutata'],
      [passeggeri[3], altroConcluso.body.id, 'Annullata'],
    ];
    for (const [passeggero, viaggioId, stato] of richieste) {
      await PersistenzaService.query(
        `INSERT INTO "RichiestaPrenotazione" (stato, "passeggeroId", "viaggioId")
         VALUES ($1, $2, $3)`,
        [stato, passeggero.membroId, viaggioId],
      );
    }

    const risposta = await request(creaApp())
      .get('/api/viaggi/miei')
      .set('Cookie', contesto.cookie);

    expect(risposta.status).toBe(200);
    expect(risposta.body.attivi.map((viaggio) => viaggio.id)).toEqual([
      altroAttivo.body.id,
      attivo.body.id,
    ]);
    expect(risposta.body.conclusi.map((viaggio) => viaggio.id)).toEqual([
      altroConcluso.body.id,
      concluso.body.id,
    ]);
    const [viaggioV2, viaggioV1] = risposta.body.attivi;
    expect(viaggioV1.richieste).toHaveLength(2);
    expect(viaggioV1.richieste).toEqual(expect.arrayContaining([
      expect.objectContaining({
        stato: 'InAttesa',
        passeggero: expect.objectContaining({
          id: passeggeri[0].membroId,
          nome: 'Anna',
          cognome: 'Test',
        }),
      }),
      expect.objectContaining({
        stato: 'Accettata',
        passeggero: expect.objectContaining({
          id: passeggeri[1].membroId,
          nome: 'Marco',
          cognome: 'Test',
        }),
      }),
    ]));
    expect(viaggioV2.richieste).toEqual([]);
    expect(risposta.body.conclusi.map((viaggio) => viaggio.richieste[0])).toMatchObject([
      {
        stato: 'Annullata',
        passeggero: { id: passeggeri[3].membroId },
      },
      {
        stato: 'Rifiutata',
        passeggero: { id: passeggeri[2].membroId },
      },
    ]);
  });

  test('TC_TRIP_04.02 - I miei viaggi: esclude il cancellato da un elenco misto', async () => {
    const v1 = await pubblica(contesto, datiViaggio(contesto.sede.id));
    const v2 = await pubblica(contesto, datiViaggio(contesto.sede.id, {
      dataOraPartenza: '2026-12-02T08:00:00+01:00',
    }));
    const v3 = await pubblica(contesto, datiViaggio(contesto.sede.id, {
      dataOraPartenza: '2026-12-04T08:00:00+01:00',
    }));
    const v4 = await pubblica(contesto, datiViaggio(contesto.sede.id, {
      dataOraPartenza: '2026-12-05T08:00:00+01:00',
    }));
    const v5 = await pubblica(contesto, datiViaggio(contesto.sede.id, {
      dataOraPartenza: '2026-12-06T08:00:00+01:00',
    }));
    expect([v1, v2, v3, v4, v5].map(({ status }) => status)).toEqual([201, 201, 201, 201, 201]);

    await PersistenzaService.query(
      'UPDATE "Viaggio" SET stato = $1 WHERE id = ANY($2::integer[])',
      ['Concluso', [v3.body.id, v4.body.id]],
    );
    await PersistenzaService.query(
      'UPDATE "Viaggio" SET stato = $1 WHERE id = $2',
      ['Cancellato', v5.body.id],
    );

    const risposta = await request(creaApp())
      .get('/api/viaggi/miei')
      .set('Cookie', contesto.cookie);

    expect(risposta.status).toBe(200);
    expect(risposta.body.attivi.map(({ id }) => id)).toEqual([v2.body.id, v1.body.id]);
    expect(risposta.body.conclusi.map(({ id }) => id)).toEqual([v4.body.id, v3.body.id]);
  });

  test('TC_TRIP_04.03 - I miei viaggi: restituisce elenchi vuoti senza viaggi', async () => {
    const risposta = await request(creaApp())
      .get('/api/viaggi/miei')
      .set('Cookie', contesto.cookie);

    expect(risposta.status).toBe(200);
    expect(risposta.body).toEqual({ attivi: [], conclusi: [] });
  });
});
