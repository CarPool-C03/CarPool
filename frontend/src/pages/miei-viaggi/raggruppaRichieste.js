function perPartenzaCrescente(a, b) {
  return new Date(a.viaggio.dataOraPartenza) - new Date(b.viaggio.dataOraPartenza);
}

function perPartenzaDecrescente(a, b) {
  return new Date(b.viaggio.dataOraPartenza) - new Date(a.viaggio.dataOraPartenza);
}

export function raggruppaRichieste(richieste) {
  const inProgramma = richieste
    .filter((elemento) => elemento.stato === 'Accettata' &&
      elemento.viaggio?.stato === 'Attivo')
    .sort(perPartenzaCrescente);
  const inAttesa = richieste
    .filter((elemento) => elemento.stato === 'InAttesa')
    .sort(perPartenzaCrescente);
  const completati = richieste
    .filter((elemento) => elemento.stato === 'Completata')
    .sort(perPartenzaDecrescente);
  return { inProgramma, inAttesa, completati };
}
