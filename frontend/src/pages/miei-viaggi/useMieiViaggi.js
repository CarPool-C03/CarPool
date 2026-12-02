import { useCallback, useEffect, useState } from 'react';
import { ErroreApi, richiesta } from '../../api/client.js';

export function useMieiViaggi() {
  const [viaggi, setViaggi] = useState(null);
  const [errore, setErrore] = useState('');
  const [richieste, setRichieste] = useState(null);
  const [erroreRichieste, setErroreRichieste] = useState('');
  const [eliminazioneId, setEliminazioneId] = useState(null);
  const [viaggioDaCancellare, setViaggioDaCancellare] = useState(null);

  useEffect(() => {
    let attivo = true;
    richiesta('/api/viaggi/miei')
      .then((risposta) => {
        if (!Array.isArray(risposta?.attivi) || !Array.isArray(risposta?.conclusi)) {
          throw new Error('Risposta non valida durante il caricamento dei viaggi');
        }
        if (attivo) setViaggi(risposta);
      })
      .catch((erroreCaricamento) => {
        if (attivo) {
          setErrore({
            messaggio: erroreCaricamento.message,
            api: erroreCaricamento instanceof ErroreApi,
          });
        }
      });
    return () => {
      attivo = false;
    };
  }, []);

  const caricaRichieste = useCallback(async () => {
    const risposta = await richiesta('/api/richieste/mie');
    if (!Array.isArray(risposta?.richieste)) {
      throw new Error('Risposta non valida durante il caricamento delle prenotazioni');
    }
    return risposta.richieste;
  }, []);

  useEffect(() => {
    let attivo = true;
    caricaRichieste()
      .then((risultato) => {
        if (attivo) setRichieste(risultato);
      })
      .catch((erroreCaricamento) => {
        if (attivo) setErroreRichieste(erroreCaricamento.message);
      });
    return () => {
      attivo = false;
    };
  }, [caricaRichieste]);

  async function ricaricaRichieste() {
    try {
      setRichieste(await caricaRichieste());
      setErroreRichieste('');
    } catch (erroreCaricamento) {
      setErroreRichieste(erroreCaricamento.message);
    }
  }

  function aggiornaRichiesta(id, stato) {
    setRichieste((correnti) => correnti.map((elemento) => (
      elemento.id === id ? { ...elemento, stato } : elemento
    )));
  }

  function cancella(viaggio) {
    setViaggioDaCancellare(viaggio);
  }

  async function confermaCancellazione() {
    const viaggio = viaggioDaCancellare;
    if (!viaggio) return;
    setErrore(null);
    setEliminazioneId(viaggio.id);
    try {
      await richiesta(`/api/viaggi/${viaggio.id}`, { metodo: 'DELETE' });
      setViaggi((correnti) => ({
        ...correnti,
        attivi: correnti.attivi.filter((elemento) => elemento.id !== viaggio.id),
      }));
      setViaggioDaCancellare(null);
    } catch (erroreCancellazione) {
      setErrore({
        messaggio: erroreCancellazione.message,
        api: erroreCancellazione instanceof ErroreApi,
      });
      setViaggioDaCancellare(null);
    } finally {
      setEliminazioneId(null);
    }
  }

  function chiudiDialog() {
    if (eliminazioneId === null) setViaggioDaCancellare(null);
  }

  return {
    viaggi,
    errore,
    richieste,
    erroreRichieste,
    ricaricaRichieste,
    aggiornaRichiesta,
    eliminazioneId,
    viaggioDaCancellare,
    cancella,
    confermaCancellazione,
    chiudiDialog,
  };
}
