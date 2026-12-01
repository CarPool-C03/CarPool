// Casi di test di UC_ADM_04 (docs/test/cp_UC_ADM_04.md). TC_ADM_04.06 è nel frontend (MembriRuoli.test.jsx).
const { randomUUID } = require('node:crypto');
const request = require('supertest');
const { creaApp } = require('../../src/app');
const PersistenzaService = require('../../src/subsystems/persistenza/PersistenzaService');
const { PASSWORD, creaAccount, eliminaAccount } = require('../auth/fixture');

async function login(email) {
  const risposta = await request(creaApp()).post('/api/auth/login').send({ email, password: PASSWORD });
  return risposta.headers['set-cookie'][0].split(';')[0];
}

async function creaOrganizzazioneUnisa() {
  const [organizzazione] = await PersistenzaService.query(
    'INSERT INTO "Organizzazione" ("denominazione") VALUES ($1) RETURNING id',
    ['Università degli Studi di Salerno'],
  );
  await PersistenzaService.query(
    'INSERT INTO "DominioEmail" ("dominio", "organizzazioneId") VALUES ($1, $2)',
    ['studenti.unisa.it', organizzazione.id],
  );
  return organizzazione;
}

async function membroConEmail(email, stato = 'Attivo', opzioni = {}) {
  const account = await creaAccount({ stato });
  const { nome = 'Utente', cognome = 'Test', organizzazioneId } = opzioni;
  await PersistenzaService.query('UPDATE "Account" SET email = $1 WHERE id = $2', [email, account.id]);
  await PersistenzaService.query(
    `UPDATE "Membro" SET nome = $1, cognome = $2,
       "organizzazioneId" = COALESCE($3, "organizzazioneId")
     WHERE id = $4`,
    [nome, cognome, organizzazioneId ?? null, account.membroId],
  );
  return { ...account, email };
}

async function ruoloDi(membroId) {
  const [riga] = await PersistenzaService.query(
    `SELECT m."ruoloMobilityManager" AS ruolo, a.stato FROM "Membro" m
     JOIN "Account" a ON a.id = m."accountId" WHERE m.id = $1`,
    [membroId],
  );
  return riga;
}

describe('UC_ADM_04 - casi TCS', () => {
  let admin;
  let cookie;
  let dominio;
  let unisa;
  const membri = [];
  const app = () => request(creaApp());

  beforeEach(async () => {
    admin = await creaAccount({ tipoAccount: 'Amministratore' });
    cookie = await login(admin.email);
    unisa = await creaOrganizzazioneUnisa();
    dominio = `${randomUUID().slice(0, 8)}.studenti.example`;
  });

  afterEach(async () => {
    for (const m of membri.splice(0)) await eliminaAccount(m);
    await eliminaAccount(admin);
    if (unisa) {
      await PersistenzaService.query('DELETE FROM "DominioEmail" WHERE "organizzazioneId" = $1', [unisa.id]);
      await PersistenzaService.query('DELETE FROM "Organizzazione" WHERE id = $1', [unisa.id]);
      unisa = null;
    }
  });

  afterAll(async () => {
    await PersistenzaService.chiudi();
  });

  test('TC_ADM_04.01 - ricerca di meno di 3 caratteri: errore sul campo email', async () => {
    const risposta = await app().get('/api/membri').query({ email: 'sa' }).set('Cookie', cookie);
    expect(risposta.status).toBe(400);
    expect(risposta.body.errori).toEqual([expect.objectContaining({ campo: 'email' })]);
  });

  test('TC_ADM_04.02 - nessun Membro corrispondente: elenco vuoto', async () => {
    const risposta = await app().get('/api/membri').query({ email: `nessuno.${dominio}` }).set('Cookie', cookie);
    expect(risposta.status).toBe(200);
    expect(risposta.body).toEqual([]);
  });

  test('TC_ADM_04.03 - più Membri: tutti e soli i corrispondenti con stato, ruolo e organizzazione', async () => {
    const membriUnisa = [
      { nome: 'Luca', cognome: 'Verdi', email: 'luca.verdi@studenti.unisa.it', ruolo: false },
      { nome: 'Anna', cognome: 'Bianchi', email: 'anna.bianchi@studenti.unisa.it', ruolo: false },
      { nome: 'Marco', cognome: 'Russo', email: 'marco.russo@studenti.unisa.it', ruolo: false },
      { nome: 'Sara', cognome: 'Galli', email: 'sara.galli@studenti.unisa.it', ruolo: false },
      { nome: 'Paolo', cognome: 'Neri', email: 'paolo.neri@studenti.unisa.it', ruolo: true },
    ];
    for (const membro of membriUnisa) {
      const account = await membroConEmail(membro.email, 'Attivo', {
        nome: membro.nome,
        cognome: membro.cognome,
        organizzazioneId: unisa.id,
      });
      if (membro.ruolo) {
        await PersistenzaService.query(
          'UPDATE "Membro" SET "ruoloMobilityManager" = TRUE WHERE id = $1',
          [account.membroId],
        );
      }
      membri.push(account);
    }

    const risposta = await app()
      .get('/api/membri')
      .query({ email: 'studenti.unisa.it' })
      .set('Cookie', cookie);

    expect(risposta.status).toBe(200);
    expect(risposta.body).toHaveLength(5);
    expect(risposta.body.map(({ email }) => email).sort())
      .toEqual(membriUnisa.map(({ email }) => email).sort());
    for (const membro of risposta.body) {
      expect(membro).toMatchObject({
        statoAccount: 'Attivo',
        organizzazione: { id: unisa.id, denominazione: 'Università degli Studi di Salerno' },
      });
    }
    expect(
      risposta.body
        .filter(({ ruoloMobilityManager }) => ruoloMobilityManager)
        .map(({ email }) => email),
    ).toEqual(['paolo.neri@studenti.unisa.it']);
    expect(risposta.body).not.toContainEqual(expect.objectContaining({ email: admin.email }));
  });

  test('TC_ADM_04.04 - account In attesa di verifica: ACCOUNT_NON_ATTIVO, ruolo non assegnato', async () => {
    const mario = await membroConEmail(`mario.rossi@${dominio}`, 'InAttesaDiVerifica');
    membri.push(mario);
    const risposta = await app().put(`/api/membri/${mario.membroId}/ruolo-mm`).set('Cookie', cookie);
    expect(risposta.status).toBe(409);
    expect(risposta.body.errore.codice).toBe('ACCOUNT_NON_ATTIVO');
    expect(await ruoloDi(mario.membroId)).toEqual({ ruolo: false, stato: 'InAttesaDiVerifica' });
  });

  test('TC_ADM_04.05 - account Eliminato: ACCOUNT_NON_ATTIVO, stato invariato', async () => {
    const eliminato = await membroConEmail(`eliminato@${dominio}`, 'Eliminato');
    membri.push(eliminato);
    const risposta = await app().put(`/api/membri/${eliminato.membroId}/ruolo-mm`).set('Cookie', cookie);
    expect(risposta.status).toBe(409);
    expect(risposta.body.errore.codice).toBe('ACCOUNT_NON_ATTIVO');
    expect(await ruoloDi(eliminato.membroId)).toEqual({ ruolo: false, stato: 'Eliminato' });
  });

  test('TC_ADM_04.07 - account Attivo: ruolo assegnato e visibile al login successivo', async () => {
    const sara = await membroConEmail(`sara.galli@${dominio}`);
    membri.push(sara);
    const risposta = await app().put(`/api/membri/${sara.membroId}/ruolo-mm`).set('Cookie', cookie);
    expect(risposta.status).toBe(200);
    expect(await ruoloDi(sara.membroId)).toEqual({ ruolo: true, stato: 'Attivo' });
    const me = await app().get('/api/auth/me').set('Cookie', await login(sara.email));
    expect(JSON.stringify(me.body)).toContain('MobilityManager');
  });
});
