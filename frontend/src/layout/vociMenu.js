export const VOCI_MEMBRO = [
  { etichetta: 'Home', percorso: '/home' },
  { etichetta: 'Cerca viaggi', percorso: '/ricerca' },
  { etichetta: 'I miei viaggi', percorso: '/miei-viaggi' },
  { etichetta: 'Prenotazioni', percorso: '/prenotazioni' },
  { etichetta: 'Valutazioni', percorso: '/valutazioni', contaValutazioni: true },
  { etichetta: 'Profilo e veicolo', percorso: '/profilo' },
];

const VOCI_ADMIN = [
  { etichetta: 'Dashboard', percorso: '/admin' },
  { etichetta: 'Organizzazioni', percorso: '/admin/organizzazioni' },
  { etichetta: 'Membri e ruoli', percorso: '/admin/membri' },
];

export function vociPerUtente(utente) {
  if (!utente) {
    return [
      { etichetta: 'Accedi', percorso: '/login' },
      { etichetta: 'Registrati', percorso: '/registrazione' },
    ];
  }
  if (utente.ruolo === 'Amministratore') return VOCI_ADMIN;
  if (utente.ruolo === 'MobilityManager') {
    return [
      ...VOCI_MEMBRO.slice(0, 3),
      { etichetta: 'Report PSCL', percorso: '/report' },
      ...VOCI_MEMBRO.slice(3),
    ];
  }
  return VOCI_MEMBRO;
}
