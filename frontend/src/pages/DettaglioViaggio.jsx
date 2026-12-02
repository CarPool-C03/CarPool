import {
  MessageBar,
  MessageBarBody,
  Spinner,
  Text,
  Title1,
  makeStyles,
} from '@fluentui/react-components';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useUtente } from '../auth/UtenteContext.jsx';
import { richiesta } from '../api/client.js';
import BottoneIndietro from '../components/BottoneIndietro.jsx';
import { useAnnullaRichiesta } from './prenotazioni/useAnnullaRichiesta.js';
import SchedaDettaglioViaggio from './SchedaDettaglioViaggio.jsx';

const useStyles = makeStyles({
  pagina: { display: 'flex', flexDirection: 'column', gap: '24px' },
});

export default function DettaglioViaggio() {
  const styles = useStyles();
  const { id } = useParams();
  const navigate = useNavigate();
  const { utente } = useUtente();
  const [dettaglio, setDettaglio] = useState(null);
  const [idInvio, setIdInvio] = useState(null);
  const [versione, setVersione] = useState(0);
  const generazione = useRef(0);

  useEffect(() => {
    const generazioneCorrente = generazione.current + 1;
    generazione.current = generazioneCorrente;
    let attivo = true;

    Promise.all([
      richiesta(`/api/viaggi/${id}`),
      richiesta('/api/richieste/mie'),
    ])
      .then(([datiViaggio, datiRichieste]) => {
        if (
          !Number.isSafeInteger(Number(id)) ||
          !Number.isSafeInteger(datiViaggio?.id) ||
          datiViaggio.id !== Number(id) ||
          !datiViaggio.conducente ||
          typeof datiViaggio.puntoPartenza !== 'string' ||
          !Array.isArray(datiRichieste?.richieste)
        ) {
          throw new Error('Risposta non valida durante il caricamento del viaggio');
        }
        if (!attivo || generazione.current !== generazioneCorrente) return;
        const esistente = datiRichieste.richieste.find((elemento) => (
          elemento?.viaggio?.id === datiViaggio.id &&
          ['InAttesa', 'Accettata'].includes(elemento.stato)
        ));
        setDettaglio({
          id,
          viaggio: datiViaggio,
          richiestaAttiva: esistente ?? null,
          errore: null,
        });
      })
      .catch((erroreCaricamento) => {
        if (attivo && generazione.current === generazioneCorrente) {
          setDettaglio({
            id,
            viaggio: null,
            richiestaAttiva: null,
            errore: {
              fase: 'caricamento',
              messaggio: erroreCaricamento.message,
              stato: erroreCaricamento?.stato ?? null,
            },
          });
        }
      });

    return () => {
      attivo = false;
      if (generazione.current === generazioneCorrente) {
        generazione.current += 1;
      }
    };
  }, [id, versione]);

  const { annulla, inCorsoId, errore: erroreAnnullamento } = useAnnullaRichiesta({
    onAnnullata: () => {
      setDettaglio((corrente) => (
        corrente?.id === id ? { ...corrente, richiestaAttiva: null, errore: null } : corrente
      ));
    },
    onErrore: (errore) => {
      if (errore.stato === 409) setVersione((corrente) => corrente + 1);
    },
  });

  async function annullaPrenotazione() {
    if (!richiestaAttiva) return;
    await annulla(richiestaAttiva);
  }

  function tornaIndietro() {
    if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate('/ricerca');
    }
  }

  async function richiediPosto() {
    const generazioneInvio = generazione.current;
    setIdInvio(id);
    setDettaglio((corrente) => (
      corrente?.id === id ? { ...corrente, errore: null } : corrente
    ));
    try {
      const creata = await richiesta(`/api/viaggi/${id}/richieste`, { metodo: 'POST' });
      if (creata?.stato !== 'InAttesa' || !Number.isSafeInteger(creata.id)) {
        throw new Error('Risposta non valida durante la richiesta del posto');
      }
      if (generazione.current === generazioneInvio) {
        setDettaglio((corrente) => (
          corrente?.id === id
            ? { ...corrente, richiestaAttiva: creata, errore: null }
            : corrente
        ));
      }
    } catch (erroreRichiesta) {
      if (generazione.current === generazioneInvio) {
        setDettaglio((corrente) => (
          corrente?.id === id
            ? {
                ...corrente,
                errore: {
                  fase: 'invio',
                  messaggio: erroreRichiesta.message,
                  stato: erroreRichiesta?.stato ?? null,
                },
              }
            : corrente
        ));
      }
    } finally {
      setIdInvio((corrente) => (corrente === id ? null : corrente));
    }
  }

  const dettaglioCorrente = dettaglio?.id === id ? dettaglio : null;
  const viaggio = dettaglioCorrente?.viaggio ?? null;
  const richiestaAttiva = dettaglioCorrente?.richiestaAttiva ?? null;
  const messaggioErrore = dettaglioCorrente?.errore?.messaggio ?? '';
  const erroreConflitto =
    dettaglioCorrente?.errore?.fase === 'invio' &&
    dettaglioCorrente.errore.stato === 409;
  const caricamento = dettaglioCorrente === null;
  const viaggioProprio = viaggio?.conducente?.id === utente?.membro?.id;
  const mostraPulsante = viaggio?.stato === 'Attivo' && !viaggioProprio && !richiestaAttiva;
  const invio = idInvio === id;

  return (
    <section className={styles.pagina}>
      <BottoneIndietro onClick={tornaIndietro} />
      <Title1 as="h1">Dettaglio viaggio</Title1>
      {messaggioErrore && !erroreConflitto && (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>{messaggioErrore}</MessageBarBody>
        </MessageBar>
      )}
      {erroreAnnullamento && (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>{erroreAnnullamento.messaggio}</MessageBarBody>
        </MessageBar>
      )}
      {caricamento ? (
        <Spinner label="Caricamento viaggio" />
      ) : viaggio ? (
        <SchedaDettaglioViaggio
          viaggio={viaggio}
          richiestaAttiva={richiestaAttiva}
          errore={erroreConflitto ? messaggioErrore : ''}
          mostraPulsante={mostraPulsante}
          invio={invio}
          onRichiediPosto={richiediPosto}
          onAnnulla={annullaPrenotazione}
          annullamentoInCorso={inCorsoId !== null}
          viaggioProprio={viaggioProprio}
          onGestisciRichieste={() => navigate(`/miei-viaggi/${id}/richieste`)}
          onModifica={() => navigate(`/miei-viaggi/${id}/modifica`)}
        />
      ) : !messaggioErrore ? (
        <Text>Viaggio non disponibile.</Text>
      ) : null}
    </section>
  );
}
