const ETICHETTE_RICHIESTA = {
  InAttesa: 'In attesa',
  Accettata: 'Accettata',
  Rifiutata: 'Rifiutata',
  Annullata: 'Annullata',
  Completata: 'Completata',
};

const COLORI_RICHIESTA = {
  InAttesa: 'warning',
  Accettata: 'success',
  Rifiutata: 'subtle',
  Annullata: 'subtle',
  Completata: 'success',
};

const ETICHETTE_VIAGGIO = {
  Attivo: 'Attivo',
  Concluso: 'Concluso',
  Cancellato: 'Cancellato',
};

const COLORI_VIAGGIO = {
  Attivo: 'success',
  Concluso: 'informative',
  Cancellato: 'danger',
};

export function etichettaRichiesta(stato) {
  return ETICHETTE_RICHIESTA[stato] ?? stato;
}

export function coloreRichiesta(stato) {
  return COLORI_RICHIESTA[stato] ?? 'subtle';
}

export function etichettaViaggio(stato) {
  return ETICHETTE_VIAGGIO[stato] ?? stato;
}

export function coloreViaggio(stato) {
  return COLORI_VIAGGIO[stato] ?? 'informative';
}
