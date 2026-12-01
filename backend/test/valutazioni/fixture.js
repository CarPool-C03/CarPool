const request = require('supertest');
const { creaApp } = require('../../src/app');
const PersistenzaService = require('../../src/subsystems/persistenza/PersistenzaService');
const {
  creaContesto: creaContestoBase,
  creaRichiesta,
  creaViaggio,
  aggiungiPasseggero,
  fissaOrologio,
  pulisciContesto,
  ripristinaOrologio,
} = require('../richieste/fixture');
const { PASSWORD } = require('../auth/fixture');

async function creaContesto() {
  fissaOrologio();
  return creaContestoBase();
}

async function preparaSara(contesto) {
  const sara = await aggiungiPasseggero(contesto);
  await PersistenzaService.query(
    'UPDATE "Membro" SET nome = $1, cognome = $2 WHERE id = $3',
    ['Sara', 'Galli', sara.membroId],
  );
  const risposta = await request(creaApp()).post('/api/auth/login')
    .send({ email: sara.email, password: PASSWORD });
  return risposta.headers['set-cookie'][0].split(';')[0];
}

async function valutazioniRegistrate() {
  return PersistenzaService.query('SELECT * FROM "Valutazione" ORDER BY id');
}

async function viaggioConPartecipante(contesto, {
  statoViaggio = 'Concluso',
  passeggeroId = contesto.passeggero.membroId,
  statoRichiesta = 'Completata',
} = {}) {
  const viaggioId = await creaViaggio(contesto, { stato: statoViaggio });
  await creaRichiesta(viaggioId, passeggeroId, statoRichiesta);
  return viaggioId;
}

async function valuta(cookie, viaggioId, dati) {
  return request(creaApp())
    .post(`/api/viaggi/${viaggioId}/valutazioni`)
    .set('Cookie', cookie)
    .send(dati);
}

async function aggiungiValutazione({ autoreId, valutatoId, viaggioId, punteggio, commento = null }) {
  const [valutazione] = await PersistenzaService.query(
    `INSERT INTO "Valutazione"
      ("autoreId", "valutatoId", "viaggioId", punteggio, commento)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [autoreId, valutatoId, viaggioId, punteggio, commento],
  );
  return valutazione.id;
}

async function pulisciValutazioni(contesto) {
  try {
    if (contesto?.viaggiId.length) {
      await PersistenzaService.query(
        'DELETE FROM "Valutazione" WHERE "viaggioId" = ANY($1::integer[])',
        [contesto.viaggiId],
      );
    }
    await pulisciContesto(contesto);
  } finally {
    ripristinaOrologio();
  }
}

module.exports = {
  PersistenzaService,
  aggiungiValutazione,
  creaContesto,
  creaRichiesta,
  creaViaggio,
  pulisciValutazioni,
  preparaSara,
  valuta,
  valutazioniRegistrate,
  viaggioConPartecipante,
};
