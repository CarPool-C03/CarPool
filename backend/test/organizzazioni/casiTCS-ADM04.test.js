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

async function membroConEmail(email, stato = 'Attivo') {
  const account = await creaAccount({ stato });
  await PersistenzaService.query('UPDATE "Account" SET email = $1 WHERE id = $2', [email, account.id]);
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
  const membri = [];
  const app = () => request(creaApp());

  beforeEach(async () => {
    admin = await creaAccount({ tipoAccount: 'Amministratore' });
    cookie = await login(admin.email);
    dominio = `${randomUUID().slice(0, 8)}.studenti.example`;
  });

  afterEach(async () => {
    for (const m of membri.splice(0)) await eliminaAccount(m);
    await eliminaAccount(admin);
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
    membri.push(await membroConEmail(`sara.galli@${dominio}`));
    membri.push(await membroConEmail(`paolo.neri@${dominio}`));
    const risposta = await app().get('/api/membri').query({ email: dominio }).set('Cookie', cookie);
    expect(risposta.status).toBe(200);
    expect(risposta.body.map((m) => m.email)).toEqual([`paolo.neri@${dominio}`, `sara.galli@${dominio}`]);
    for (const m of risposta.body) {
      expect(m).toMatchObject({ statoAccount: 'Attivo', ruoloMobilityManager: false });
      expect(m.organizzazione).toEqual(expect.objectContaining({ denominazione: expect.any(String) }));
    }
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
