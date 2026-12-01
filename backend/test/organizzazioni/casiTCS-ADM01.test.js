// Casi di test di UC_ADM_01 (docs/test/cp_UC_ADM_01.md): un test per test frame.
const { randomUUID } = require('node:crypto');
const OrganizzazioneService = require('../../src/subsystems/organizzazioni/OrganizzazioneService');
const PersistenzaService = require('../../src/subsystems/persistenza/PersistenzaService');
const { creaAccount, eliminaAccount } = require('../auth/fixture');

const dominio = () => `${randomUUID().replace(/-/g, '')}.example`;

function datiComuni() {
  return {
    denominazione: `Tecnopolo Demo ${randomUUID()}`,
    sedi: [{ nome: 'Sede centrale', indirizzo: 'Via delle Prove, 1' }],
    domini: [dominio()],
  };
}

async function conteggi() {
  const [riga] = await PersistenzaService.query(
    `SELECT (SELECT COUNT(*) FROM "Organizzazione")::int AS org,
            (SELECT COUNT(*) FROM "Sede")::int AS sedi,
            (SELECT COUNT(*) FROM "DominioEmail")::int AS domini`,
  );
  return riga;
}

async function eliminaOrganizzazione(id) {
  await PersistenzaService.transazione(async (tx) => {
    await tx.query('DELETE FROM "Sede" WHERE "organizzazioneId" = $1', [id]);
    await tx.query('DELETE FROM "DominioEmail" WHERE "organizzazioneId" = $1', [id]);
    await tx.query('DELETE FROM "Organizzazione" WHERE id = $1', [id]);
  });
}

async function attendiErroreSuCampo(dati, campo) {
  const prima = await conteggi();
  await expect(OrganizzazioneService.registraOrganizzazione(dati)).rejects.toMatchObject({
    errori: expect.arrayContaining([expect.objectContaining({ campo })]),
  });
  expect(await conteggi()).toEqual(prima);
}

describe('UC_ADM_01 - casi TCS', () => {
  let account;
  const create = [];

  beforeEach(async () => {
    account = await creaAccount();
  });

  afterEach(async () => {
    for (const id of create.splice(0)) await eliminaOrganizzazione(id);
    await eliminaAccount(account);
  });

  afterAll(async () => {
    await PersistenzaService.chiudi();
  });

  test('TC_ADM_01.01 - denominazione mancante: errore e nulla registrato', async () => {
    const dati = datiComuni();
    delete dati.denominazione;
    await attendiErroreSuCampo(dati, 'denominazione');
  });

  test('TC_ADM_01.02 - denominazione di 201 caratteri: errore e nulla registrato', async () => {
    await attendiErroreSuCampo({ ...datiComuni(), denominazione: 'x'.repeat(201) }, 'denominazione');
  });

  test('TC_ADM_01.03 - nessuna sede: errore sulle sedi', async () => {
    await attendiErroreSuCampo({ ...datiComuni(), sedi: [] }, 'sedi');
  });

  test('TC_ADM_01.04 - sede senza indirizzo: errore su sedi[0].indirizzo', async () => {
    await attendiErroreSuCampo(
      { ...datiComuni(), sedi: [{ nome: 'Sede centrale', indirizzo: '' }] },
      'sedi[0].indirizzo',
    );
  });

  test('TC_ADM_01.05 - nessun dominio: errore sui domini', async () => {
    await attendiErroreSuCampo({ ...datiComuni(), domini: [] }, 'domini');
  });

  test('TC_ADM_01.06 - dominio con @: errore su domini[0]', async () => {
    await attendiErroreSuCampo({ ...datiComuni(), domini: ['info@tecnopolo.example'] }, 'domini[0]');
  });

  test('TC_ADM_01.07 - dominio ripetuto: errore su domini[1]', async () => {
    const d = dominio();
    await attendiErroreSuCampo({ ...datiComuni(), domini: [d, d] }, 'domini[1]');
  });

  test('TC_ADM_01.08 - dominio già di un’altra organizzazione: nulla registrato', async () => {
    const [esistente] = await PersistenzaService.query(
      'SELECT dominio FROM "DominioEmail" WHERE "organizzazioneId" = $1',
      [account.organizzazioneId],
    );
    const libero = dominio();
    await attendiErroreSuCampo({ ...datiComuni(), domini: [libero, esistente.dominio] }, 'domini[1]');
    const righe = await PersistenzaService.query(
      'SELECT 1 FROM "DominioEmail" WHERE dominio = $1',
      [libero],
    );
    expect(righe).toHaveLength(0);
    await expect(OrganizzazioneService.riconosciDominio(`mario.rossi@${libero}`)).resolves.toBeNull();
  });

  test('TC_ADM_01.09 - una sede e un dominio: organizzazione attiva, dominio riconosciuto subito', async () => {
    const dati = datiComuni();
    const creata = await OrganizzazioneService.registraOrganizzazione(dati);
    create.push(creata.id);
    expect(creata.attiva).toBe(true);
    expect(creata.sedi).toHaveLength(1);
    expect(creata.domini).toEqual(dati.domini);
    await expect(OrganizzazioneService.riconosciDominio(`mario.rossi@${dati.domini[0]}`))
      .resolves.toEqual({ id: creata.id, denominazione: dati.denominazione });
  });

  test('TC_ADM_01.10 - più sedi e domini, uno in maiuscolo: domini salvati in minuscolo', async () => {
    const base = dominio();
    const dati = {
      ...datiComuni(),
      sedi: [
        { nome: 'Sede centrale', indirizzo: 'Via delle Prove, 1' },
        { nome: 'Laboratori', indirizzo: 'Via dei Test, 2' },
      ],
      domini: [base, `Lab.${base.toUpperCase()}`],
    };
    const creata = await OrganizzazioneService.registraOrganizzazione(dati);
    create.push(creata.id);
    expect(creata.attiva).toBe(true);
    expect(creata.sedi).toHaveLength(2);
    expect(creata.domini).toEqual([base, `lab.${base}`]);
  });
});
