function partenza(viaggio) {
  return new Date(viaggio.dataOraPartenza).getTime();
}

export function prossimoViaggio({
  viaggiConducente,
  richieste,
  adesso = Date.now(),
}) {
  const candidati = [];
  for (const viaggio of viaggiConducente?.attivi ?? []) {
    if (partenza(viaggio) > adesso) {
      candidati.push({ ruolo: 'Conducente', viaggio });
    }
  }
  for (const richiesta of richieste ?? []) {
    if (
      richiesta.stato === 'Accettata' &&
      richiesta.viaggio?.stato === 'Attivo' &&
      partenza(richiesta.viaggio) > adesso
    ) {
      candidati.push({
        ruolo: 'Passeggero',
        viaggio: richiesta.viaggio,
        richiesta,
      });
    }
  }
  candidati.sort((a, b) => {
    const differenza = partenza(a.viaggio) - partenza(b.viaggio);
    if (differenza !== 0) return differenza;
    return a.ruolo === 'Conducente' ? -1 : 1;
  });
  return candidati[0] ?? null;
}
