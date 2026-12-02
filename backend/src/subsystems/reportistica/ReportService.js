const AccountService = require('../account/AccountService');
const OrganizzazioneService = require('../organizzazioni/OrganizzazioneService');
const ViaggioPrenotazioneService = require('../viaggiPrenotazioni/ViaggioPrenotazioneService');
const GeneraReportControl = require('./GeneraReportControl');
const { ErroreValidazione, ErroreNonAutorizzato } = require('../../comune/errori');

function erroriSedeId(sedeId) {
  if (
    typeof sedeId !== 'string' ||
    !/^[1-9]\d*$/.test(sedeId) ||
    !Number.isSafeInteger(Number(sedeId))
  ) {
    return [{ campo: 'sedeId', messaggio: 'Seleziona una sede valida' }];
  }
  return [];
}

async function generaReport(membroId, sedeId, dal, al) {
  const errori = [
    ...erroriSedeId(sedeId),
    ...GeneraReportControl.erroriPeriodo(dal, al),
  ];
  if (errori.length) throw new ErroreValidazione(errori);
  const idSede = Number(sedeId);
  const profilo = await AccountService.profilo(membroId);
  const sedi = await OrganizzazioneService.sediOrganizzazione(profilo.organizzazione.id);
  const sede = sedi.find((elemento) => elemento.id === idSede);
  if (!sede) {
    throw new ErroreNonAutorizzato('La sede non appartiene alla tua organizzazione');
  }
  await ViaggioPrenotazioneService.aggiornaViaggiConclusi();
  return GeneraReportControl.generaReport(sede, dal, al);
}

module.exports = { generaReport };
