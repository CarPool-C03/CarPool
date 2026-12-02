export function leggiFiltri(search) {
  const parametri = new URLSearchParams(search);
  return {
    zona: parametri.get('zona') ?? '',
    sedeId: parametri.get('sedeId') ?? '',
    data: parametri.get('data') ?? '',
    orarioMinimo: parametri.get('orarioMinimo') ?? '',
  };
}

export function urlRicerca(filtri) {
  const parametri = new URLSearchParams(filtri);
  return `/api/viaggi/ricerca?${parametri.toString()}`;
}

export function paginaDaSearch(search) {
  const pagina = Number(new URLSearchParams(search).get('pagina'));
  return Number.isSafeInteger(pagina) && pagina > 0 ? pagina : 1;
}

export function urlViaggiDisponibili(pagina) {
  return `/api/viaggi/disponibili?pagina=${pagina}`;
}

function partiOraRoma(adesso, opzioni) {
  return Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Rome', ...opzioni })
      .formatToParts(adesso)
      .filter(({ type }) => type !== 'literal')
      .map(({ type, value }) => [type, value]),
  );
}

export function dataOggi(adesso = new Date()) {
  const parti = partiOraRoma(adesso, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return `${parti.year}-${parti.month}-${parti.day}`;
}

export function oraCorrenteArrotondata(adesso = new Date()) {
  const parti = partiOraRoma(adesso, {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const minuti = Math.floor(Number(parti.minute) / 15) * 15;
  return `${parti.hour}:${String(minuti).padStart(2, '0')}`;
}

export function dataOraMostrata(dataOraPartenza) {
  const data = new Date(dataOraPartenza);
  const giorno = data.toLocaleDateString('it-IT', {
    day: 'numeric',
    month: 'long',
    timeZone: 'Europe/Rome',
  });
  const orario = data.toLocaleTimeString('it-IT', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Rome',
  });
  return `${giorno} · ${orario}`;
}

export function dataMostrata(dataOraPartenza) {
  return new Date(dataOraPartenza).toLocaleDateString('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Europe/Rome',
  });
}

export function orarioMostrato(dataOraPartenza) {
  return new Date(dataOraPartenza).toLocaleTimeString('it-IT', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Rome',
  });
}

export function contributoMostrato(contributoIndicativoEuro) {
  if (contributoIndicativoEuro === null || contributoIndicativoEuro === undefined) {
    return 'Contributo non indicato';
  }
  const importo = new Intl.NumberFormat('it-IT', {
    style: 'currency',
    currency: 'EUR',
  }).format(contributoIndicativoEuro);
  return `Contributo indicativo: ${importo}`;
}
