import { useState } from 'react';
import { richiesta } from '../../api/client.js';

export function useAnnullaRichiesta({ onAnnullata, onErrore } = {}) {
  const [inCorsoId, setInCorsoId] = useState(null);
  const [errore, setErrore] = useState(null);

  async function annulla(richiestaUtente) {
    setErrore(null);
    setInCorsoId(richiestaUtente.id);
    try {
      const aggiornata = await richiesta(`/api/richieste/${richiestaUtente.id}/annulla`, {
        metodo: 'POST',
      });
      if (aggiornata?.id !== richiestaUtente.id || aggiornata.stato !== 'Annullata') {
        throw new Error('Risposta non valida durante l’annullamento della prenotazione');
      }
      onAnnullata?.(aggiornata, richiestaUtente);
      return aggiornata;
    } catch (erroreAnnullamento) {
      const dettaglio = {
        messaggio: erroreAnnullamento.message,
        codice: erroreAnnullamento?.codice ?? null,
        stato: erroreAnnullamento?.stato ?? null,
      };
      setErrore(dettaglio);
      onErrore?.(dettaglio, richiestaUtente);
      return null;
    } finally {
      setInCorsoId(null);
    }
  }

  return { annulla, inCorsoId, errore };
}
