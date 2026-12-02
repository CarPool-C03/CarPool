import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { ErroreValidazione, richiesta } from '../../api/client.js';
import {
  leggiFiltri,
  paginaDaSearch,
  urlRicerca,
  urlViaggiDisponibili,
} from '../ricercaUtilita.js';

function messaggiPerCampo(errori) {
  return Object.fromEntries(errori.map(({ campo, messaggio }) => [campo, messaggio]));
}

function gestisciErrore(erroreRicerca, setErrori, setErrore, setViaggi) {
  setViaggi(null);
  if (erroreRicerca instanceof ErroreValidazione) {
    setErrori(messaggiPerCampo(erroreRicerca.errori));
  } else {
    setErrore(erroreRicerca.message);
  }
}

function parametriRicerca(filtri) {
  return new URLSearchParams(
    Object.entries(filtri).filter(([, valore]) => Boolean(valore)),
  );
}

function haFiltriCompleti(filtri) {
  return Object.values(filtri).every(Boolean);
}

export function useRicercaViaggi(search) {
  const navigate = useNavigate();
  const [filtri, setFiltri] = useState(() => leggiFiltri(search));
  const [sedi, setSedi] = useState([]);
  const [errori, setErrori] = useState({});
  const [errore, setErrore] = useState('');
  const [viaggi, setViaggi] = useState(null);
  const [caricamento, setCaricamento] = useState(
    () => haFiltriCompleti(leggiFiltri(search)),
  );
  const [caricamentoSedi, setCaricamentoSedi] = useState(true);
  const [disponibili, setDisponibili] = useState([]);
  const [pagina, setPagina] = useState(() => paginaDaSearch(search));
  const [totale, setTotale] = useState(0);
  const [dimensionePagina, setDimensionePagina] = useState(10);
  const [erroreDisponibili, setErroreDisponibili] = useState('');
  const [caricamentoDisponibili, setCaricamentoDisponibili] = useState(true);

  useEffect(() => {
    let attivo = true;
    richiesta('/api/sedi')
      .then((risultato) => {
        if (!Array.isArray(risultato)) {
          throw new Error('Risposta non valida durante il caricamento delle sedi');
        }
        if (attivo) setSedi(risultato);
      })
      .catch((erroreSedi) => {
        if (attivo) setErrore(erroreSedi.message);
      })
      .finally(() => {
        if (attivo) setCaricamentoSedi(false);
      });
    return () => {
      attivo = false;
    };
  }, []);

  useEffect(() => {
    let attivo = true;
    const paginaCorrente = paginaDaSearch(search);
    richiesta(urlViaggiDisponibili(paginaCorrente))
      .then((risposta) => {
        if (
          !Array.isArray(risposta?.viaggi) ||
          !Number.isSafeInteger(risposta.totale) ||
          !Number.isSafeInteger(risposta.dimensionePagina)
        ) {
          throw new Error('Risposta non valida durante il caricamento dei viaggi');
        }
        if (!attivo) return;
        setDisponibili(risposta.viaggi);
        setPagina(risposta.pagina ?? paginaCorrente);
        setTotale(risposta.totale);
        setDimensionePagina(risposta.dimensionePagina);
        setErroreDisponibili('');
      })
      .catch((erroreViaggi) => {
        if (attivo) setErroreDisponibili(erroreViaggi.message);
      })
      .finally(() => {
        if (attivo) setCaricamentoDisponibili(false);
      });
    return () => {
      attivo = false;
    };
  }, [search]);

  useEffect(() => {
    let attivo = true;
    const iniziali = leggiFiltri(search);
    if (!haFiltriCompleti(iniziali)) return undefined;
    richiesta(urlRicerca(iniziali))
      .then((risposta) => {
        if (!Array.isArray(risposta?.viaggi)) {
          throw new Error('Risposta non valida durante la ricerca dei viaggi');
        }
        if (attivo) setViaggi(risposta.viaggi);
      })
      .catch((erroreRicerca) => {
        if (!attivo) return;
        gestisciErrore(erroreRicerca, setErrori, setErrore, setViaggi);
      })
      .finally(() => {
        if (attivo) setCaricamento(false);
      });
    return () => {
      attivo = false;
    };
  }, [search]);

  function aggiorna(campo, valore) {
    setFiltri((correnti) => ({ ...correnti, [campo]: valore }));
  }

  const invia = useCallback((evento) => {
    evento.preventDefault();
    const parametri = parametriRicerca(filtri);
    const ricerca = parametri.toString();
    navigate(ricerca ? `/ricerca?${ricerca}` : '/ricerca');
  }, [filtri, navigate]);

  const cambiaPagina = useCallback((nuovaPagina) => {
    const parametri = parametriRicerca(filtri);
    parametri.set('pagina', String(nuovaPagina));
    setCaricamentoDisponibili(true);
    navigate(`/ricerca?${parametri.toString()}`);
  }, [filtri, navigate]);

  function azzeraFiltri() {
    navigate('/ricerca');
  }

  return {
    filtri,
    sedi,
    errori,
    errore,
    viaggi,
    caricamento,
    caricamentoSedi,
    disponibili,
    pagina,
    totale,
    dimensionePagina,
    erroreDisponibili,
    caricamentoDisponibili,
    aggiorna,
    invia,
    cambiaPagina,
    azzeraFiltri,
  };
}
