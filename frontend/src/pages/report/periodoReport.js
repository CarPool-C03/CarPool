const FUSO = 'Europe/Rome';

function dataOggiEuropeRome(oggi) {
  if (typeof oggi === 'string') return oggi.slice(0, 10);
  const parti = new Intl.DateTimeFormat('en-GB', {
    timeZone: FUSO,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(oggi);
  const valore = (tipo) => parti.find((parte) => parte.type === tipo)?.value;
  return `${valore('year')}-${valore('month')}-${valore('day')}`;
}

function aggiungiMesi(data, mesi) {
  const [anno, mese, giorno] = data.split('-').map(Number);
  const indiceMese = mese - 1 + mesi;
  const annoFinale = anno + Math.floor(indiceMese / 12);
  const meseFinale = ((indiceMese % 12) + 12) % 12;
  const ultimoGiorno = new Date(Date.UTC(annoFinale, meseFinale + 1, 0)).getUTCDate();
  return new Date(Date.UTC(annoFinale, meseFinale, Math.min(giorno, ultimoGiorno)))
    .toISOString()
    .slice(0, 10);
}

export function periodoPredefinito(oggi = new Date()) {
  const al = dataOggiEuropeRome(oggi);
  return { dal: aggiungiMesi(al, -12), al };
}

export function formattaData(data) {
  const [anno, mese, giorno] = data.split('-');
  return `${giorno}/${mese}/${anno}`;
}

export function meseMostrato(mese) {
  const [anno, numeroMese] = mese.split('-').map(Number);
  return new Intl.DateTimeFormat('it-IT', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(anno, numeroMese - 1, 1)));
}
