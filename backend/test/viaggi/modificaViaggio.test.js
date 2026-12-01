const { randomUUID } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const request = require('supertest');
const { creaApp } = require('../../src/app');
const PersistenzaService = require('../../src/subsystems/persistenza/PersistenzaService');
const ConsoleEmailAdapter = require('../../src/subsystems/notifiche/ConsoleEmailAdapter');
const NotificaService = require('../../src/subsystems/notifiche/NotificaService');
const {
  aggiungiAccount,
  aggiungiVeicolo,
  allineaOrganizzazione,
  creaContesto,
  datiViaggio,
  fissaOrologio,
  pubblica,
  pulisciContesto,
  ripristinaOrologio,
} = require('./fixture');

async function attendiRigaInvioFallito(percorsoLog, motivo) {
  const scadenza = performance.now() + 2000;
  while (performance.now() < scadenza) {
    if (fs.existsSync(percorsoLog)) {
      const righe = fs.readFileSync(percorsoLog, 'utf8').split('\n');
      righe.pop();
      const riga = righe.find((testo) => testo.includes(motivo));
      if (riga) return JSON.parse(riga);
    }
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  throw new Error(`Riga di log non trovata per ${motivo}`);
}

describe('Modifica dei viaggi', () => {
  let contesto;

  beforeEach(async () => {
    fissaOrologio();
    contesto = await creaContesto({ veicolo: true });
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await pulisciContesto(contesto);
    ripristinaOrologio();
  });

  async function inserisciRichiesta(viaggioId, stato, opzioni) {
    const passeggero = await aggiungiAccount(contesto, opzioni);
    await allineaOrganizzazione(passeggero, contesto.conducente.organizzazioneId);
    const [richiesta] = await PersistenzaService.query(
      `INSERT INTO "RichiestaPrenotazione" (stato, "passeggeroId", "viaggioId")
       VALUES ($1, $2, $3) RETURNING id`,
      [stato, passeggero.membroId, viaggioId],
    );
    return { id: richiesta.id, passeggeroId: passeggero.membroId, email: passeggero.email };
  }

  test('TC_TRIP_04.04 - Modifica: invia RF_TRIP_18 solo alle richieste InAttesa dopo il salvataggio', async () => {
    const creata = await pubblica(contesto, datiViaggio(contesto.sede.id));
    const { email } = await inserisciRichiesta(creata.body.id, 'InAttesa', { nome: 'Anna' });
    await inserisciRichiesta(creata.body.id, 'Rifiutata');
    const dataOraPartenza = '2026-12-03T08:30:00+01:00';
    const attesa = new Date(dataOraPartenza).toISOString();
    let salvato = false;
    let salvatoAllaNotifica;
    const salva = PersistenzaService.modificaViaggio.bind(PersistenzaService);
    jest.spyOn(PersistenzaService, 'modificaViaggio').mockImplementation(async (...argomenti) => {
      const risultato = await salva(...argomenti);
      salvato = risultato.esito === 'AGGIORNATO';
      return risultato;
    });
    const notificaModifica = jest.spyOn(NotificaService, 'inviaNotificaModifica')
      .mockImplementation(() => { salvatoAllaNotifica = salvato; return true; });
    const risposta = await request(creaApp())
      .put(`/api/viaggi/${creata.body.id}`)
      .set('Cookie', contesto.cookie)
      .send(datiViaggio(contesto.sede.id, { dataOraPartenza }));

    expect(risposta.status).toBe(200);
    expect(new Date(risposta.body.dataOraPartenza).toISOString()).toBe(attesa);
    expect(notificaModifica).toHaveBeenCalledTimes(1);
    expect(notificaModifica).toHaveBeenCalledWith(email, expect.objectContaining({
      nomePasseggero: 'Anna Test',
      puntoPartenza: creata.body.puntoPartenza,
    }));
    expect(new Date(notificaModifica.mock.calls[0][1].dataOraPartenza).toISOString()).toBe(attesa);
    expect(salvatoAllaNotifica).toBe(true);
  });

  test('TC_TRIP_04.05 - Modifica: rifiutata se ci sono richieste Accettate', async () => {
    const creata = await pubblica(contesto, datiViaggio(contesto.sede.id));
    expect(creata.status).toBe(201);
    await inserisciRichiesta(creata.body.id, 'Accettata');
    const risposta = await request(creaApp())
      .put(`/api/viaggi/${creata.body.id}`)
      .set('Cookie', contesto.cookie)
      .send(datiViaggio(contesto.sede.id, { dataOraPartenza: '2026-12-03T08:30:00+01:00' }));

    expect(risposta.status).toBe(409);
    expect(risposta.body.errore.codice).toBe('VIAGGIO_CON_PRENOTAZIONI_ACCETTATE');
    const [salvato] = await PersistenzaService.query(
      'SELECT "dataOraPartenza" FROM "Viaggio" WHERE id = $1',
      [creata.body.id],
    );
    expect(new Date(salvato.dataOraPartenza)).toEqual(new Date(creata.body.dataOraPartenza));
  });

  test('TC_TRIP_04.06 - Modifica: rifiutata per un viaggio non Attivo', async () => {
    const creata = await pubblica(contesto, datiViaggio(contesto.sede.id));
    await PersistenzaService.query(
      'UPDATE "Viaggio" SET stato = $1 WHERE id = $2',
      ['Concluso', creata.body.id],
    );
    const risposta = await request(creaApp())
      .put(`/api/viaggi/${creata.body.id}`)
      .set('Cookie', contesto.cookie)
      .send(datiViaggio(contesto.sede.id, { dataOraPartenza: '2026-12-03T08:30:00+01:00' }));

    expect(risposta.status).toBe(409);
    expect(risposta.body.errore.codice).toBe('VIAGGIO_NON_ATTIVO');
    const [salvato] = await PersistenzaService.query(
      'SELECT stato, "puntoPartenza", "dataOraPartenza" FROM "Viaggio" WHERE id = $1',
      [creata.body.id],
    );
    expect(salvato).toEqual({
      stato: 'Concluso',
      dataOraPartenza: new Date(creata.body.dataOraPartenza),
      puntoPartenza: datiViaggio(contesto.sede.id).puntoPartenza,
    });
  });

  test('TC_TRIP_04.07 - Modifica e cancellazione: un altro utente riceve 403', async () => {
    const creata = await pubblica(contesto, datiViaggio(contesto.sede.id));
    const richiesta = await inserisciRichiesta(creata.body.id, 'InAttesa');
    const altro = await aggiungiAccount(contesto);
    await aggiungiVeicolo({ conducente: altro });
    const [sedeAltro] = await PersistenzaService.query(
      `INSERT INTO "Sede" (nome, indirizzo, "organizzazioneId")
       VALUES ('Sede alternativa', 'Via di prova, 2', $1) RETURNING id`,
      [altro.organizzazioneId],
    );
    contesto.sedi.push(sedeAltro);
    const modifica = await request(creaApp())
      .put(`/api/viaggi/${creata.body.id}`)
      .set('Cookie', altro.cookie)
      .send(datiViaggio(sedeAltro.id));
    const cancellazione = await request(creaApp())
      .delete(`/api/viaggi/${creata.body.id}`)
      .set('Cookie', altro.cookie);

    expect(modifica.status).toBe(403);
    expect(modifica.body.errore.codice).toBe('NON_AUTORIZZATO');
    expect(cancellazione.status).toBe(403);
    expect(cancellazione.body.errore.codice).toBe('NON_AUTORIZZATO');
    const [viaggioSalvato] = await PersistenzaService.query(
      'SELECT stato, "puntoPartenza" FROM "Viaggio" WHERE id = $1',
      [creata.body.id],
    );
    const [richiestaSalvata] = await PersistenzaService.query(
      'SELECT stato FROM "RichiestaPrenotazione" WHERE id = $1',
      [richiesta.id],
    );
    expect(viaggioSalvato).toEqual({
      stato: 'Attivo',
      puntoPartenza: datiViaggio(contesto.sede.id).puntoPartenza,
    });
    expect(richiestaSalvata.stato).toBe('InAttesa');
  });

  test('TC_TRIP_04.15 - Modifica: invio fallito non annulla il salvataggio e viene registrato', async () => {
    const creata = await pubblica(contesto, datiViaggio(contesto.sede.id));
    const { email } = await inserisciRichiesta(creata.body.id, 'InAttesa');
    const dataOraPartenza = '2026-12-03T08:30:00+01:00';
    const partenzaAttesa = new Date(dataOraPartenza).toISOString();
    const motivo = `invio rifiutato (${randomUUID()}) al destinatario`;
    const inviaEmail = jest.spyOn(ConsoleEmailAdapter.prototype, 'invia')
      .mockRejectedValue(new Error(`${motivo} ${email}`));

    const risposta = await request(creaApp())
      .put(`/api/viaggi/${creata.body.id}`)
      .set('Cookie', contesto.cookie)
      .send(datiViaggio(contesto.sede.id, { dataOraPartenza }));

    expect(risposta.status).toBe(200);
    expect(new Date(risposta.body.dataOraPartenza).toISOString()).toBe(partenzaAttesa);
    const [viaggioSalvato] = await PersistenzaService.query(
      'SELECT "dataOraPartenza" FROM "Viaggio" WHERE id = $1',
      [creata.body.id],
    );
    expect(new Date(viaggioSalvato.dataOraPartenza).toISOString()).toBe(partenzaAttesa);
    expect(inviaEmail).toHaveBeenCalledWith(expect.objectContaining({ destinatario: email }));

    const percorsoLog = path.resolve(process.env.LOG_FILE || 'logs/errori.log');
    const riga = await attendiRigaInvioFallito(percorsoLog, motivo);
    expect(riga).toMatchObject({ codice: 'INVIO_EMAIL_FALLITO', sottosistema: 'notifiche' });
    expect(JSON.stringify(riga)).not.toContain(email);
  });
});
