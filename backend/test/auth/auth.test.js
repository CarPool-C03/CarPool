const request = require('supertest');
const { creaApp } = require('../../src/app');
const PersistenzaService = require('../../src/subsystems/persistenza/PersistenzaService');
const { PASSWORD, creaAccount, eliminaAccount } = require('./fixture');

describe('Autenticazione', () => {
  let account;
  const accountAggiuntivi = [];

  beforeEach(async () => {
    account = await creaAccount();
    accountAggiuntivi.length = 0;
  });

  afterEach(async () => {
    for (const aggiuntivo of accountAggiuntivi) {
      await eliminaAccount(aggiuntivo);
    }
    await eliminaAccount(account);
  });

  test('TC_AUTH_02.04 - Login: credenziali corrette, 200 e cookie di sessione httpOnly', async () => {
    await eliminaAccount(account);
    account = await creaAccount({
      email: 'anna.bianchi@studenti.unisa.it',
      nome: 'Anna',
      cognome: 'Bianchi',
    });
    const risposta = await request(creaApp())
      .post('/api/auth/login')
      .send({ email: account.email, password: PASSWORD });

    expect(risposta.status).toBe(200);
    expect(risposta.body).toMatchObject({
      id: account.id,
      email: account.email,
      ruolo: 'Membro',
      membro: { id: account.membroId, nome: 'Anna', cognome: 'Bianchi' },
    });
    expect(risposta.headers['set-cookie'][0]).toMatch(/carpool_sessione=.*;.*HttpOnly/i);
  });

  test('TC_AUTH_02.01 - Login: password errata, 401 con messaggio generico e senza cookie', async () => {
    await eliminaAccount(account);
    account = await creaAccount({
      email: 'anna.bianchi@studenti.unisa.it',
      nome: 'Anna',
      cognome: 'Bianchi',
    });
    const app = creaApp();
    const risposta = await request(app)
      .post('/api/auth/login')
      .send({ email: account.email, password: 'password-sbagliata' });

    expect(risposta.status).toBe(401);
    expect(risposta.body.errore).toMatchObject({
      codice: 'CREDENZIALI_NON_VALIDE',
      messaggio: 'E-mail o password non valide',
    });
    expect(risposta.headers['set-cookie']).toBeUndefined();
  });

  test('TC_AUTH_02.02 - Login: account in attesa di verifica, accesso negato', async () => {
    await eliminaAccount(account);
    account = await creaAccount({
      email: 'mario.rossi@studenti.unisa.it',
      nome: 'Mario',
      cognome: 'Rossi',
      stato: 'InAttesaDiVerifica',
    });
    const risposta = await request(creaApp())
      .post('/api/auth/login')
      .send({ email: account.email, password: PASSWORD });

    expect(risposta.status).toBe(403);
    expect(risposta.body.errore.codice).toBe('ACCOUNT_NON_ATTIVO');
    expect(risposta.headers['set-cookie']).toBeUndefined();
  });

  test('TC_AUTH_02.03 - Login: account Eliminato, accesso negato', async () => {
    await PersistenzaService.query('UPDATE "Account" SET stato = $1 WHERE id = $2', [
      'Eliminato',
      account.id,
    ]);
    const risposta = await request(creaApp())
      .post('/api/auth/login')
      .send({ email: account.email, password: PASSWORD });

    expect(risposta.status).toBe(403);
    expect(risposta.body.errore.codice).toBe('ACCOUNT_NON_ATTIVO');
    expect(risposta.headers['set-cookie']).toBeUndefined();
  });

  test('TC_AUTH_02.05 - Login: Amministratore autenticato con il medesimo endpoint', async () => {
    const amministratore = await creaAccount({
      tipoAccount: 'Amministratore',
      email: 'amministratore@carpool.example',
    });
    accountAggiuntivi.push(amministratore);
    const risposta = await request(creaApp())
      .post('/api/auth/login')
      .send({ email: amministratore.email, password: PASSWORD });

    expect(risposta.status).toBe(200);
    expect(risposta.body).toMatchObject({
      id: amministratore.id,
      email: amministratore.email,
      ruolo: 'Amministratore',
      membro: null,
      organizzazione: null,
    });
    expect(risposta.headers['set-cookie'][0]).toMatch(/carpool_sessione=.*;.*HttpOnly/i);
  });
});
