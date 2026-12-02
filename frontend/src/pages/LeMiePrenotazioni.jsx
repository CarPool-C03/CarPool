import {
  MessageBar,
  MessageBarBody,
  Spinner,
  Title1,
  Title2,
  makeStyles,
} from '@fluentui/react-components';
import { useCallback, useEffect, useState } from 'react';
import AvvisoErrore from '../components/AvvisoErrore.jsx';
import ConfermaAzioneDialog from '../components/ConfermaAzioneDialog.jsx';
import StatoVuoto from '../components/StatoVuoto.jsx';
import { richiesta } from '../api/client.js';
import { useAnnullaRichiesta } from './prenotazioni/useAnnullaRichiesta.js';
import SchedaPrenotazione from './prenotazioni/SchedaPrenotazione.jsx';
import { dataOraMostrata } from './ricercaUtilita.js';

const useStyles = makeStyles({
  pagina: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-4)' },
  sezione: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-2)' },
  elenco: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-3)' },
});

function raggruppa(richieste) {
  const attive = richieste
    .filter((elemento) => ['InAttesa', 'Accettata'].includes(elemento.stato))
    .sort((a, b) => (
      new Date(a.viaggio.dataOraPartenza) - new Date(b.viaggio.dataOraPartenza)
    ));
  const storico = richieste
    .filter((elemento) => !['InAttesa', 'Accettata'].includes(elemento.stato))
    .sort((a, b) => (
      new Date(b.viaggio.dataOraPartenza) - new Date(a.viaggio.dataOraPartenza)
    ));
  return { attive, storico };
}

function annullabile(elemento) {
  return ['InAttesa', 'Accettata'].includes(elemento.stato) &&
    elemento.viaggio.stato !== 'Concluso';
}

export default function LeMiePrenotazioni() {
  const styles = useStyles();
  const [richieste, setRichieste] = useState(null);
  const [errore, setErrore] = useState('');
  const [richiestaDaAnnullare, setRichiestaDaAnnullare] = useState(null);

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
        if (attivo) setErrore(erroreCaricamento.message);
      });
    return () => {
      attivo = false;
    };
  }, [caricaRichieste]);

  const { annulla, inCorsoId, errore: erroreAnnullamento } = useAnnullaRichiesta({
    onAnnullata: (aggiornata) => {
      setRichieste((correnti) => correnti.map((elemento) => (
        elemento.id === aggiornata.id ? { ...elemento, stato: aggiornata.stato } : elemento
      )));
    },
    onErrore: (dettaglio) => {
      if (dettaglio.stato !== 409) return;
      caricaRichieste()
        .then(setRichieste)
        .catch((erroreCaricamento) => setErrore(erroreCaricamento.message));
    },
  });

  async function confermaAnnullamento() {
    const corrente = richiestaDaAnnullare;
    if (!corrente) return;
    await annulla(corrente);
    setRichiestaDaAnnullare(null);
  }

  function chiudiDialog() {
    if (inCorsoId === null) setRichiestaDaAnnullare(null);
  }

  const gruppi = richieste ? raggruppa(richieste) : { attive: [], storico: [] };

  return (
    <section className={styles.pagina}>
      <Title1 as="h1">Le mie prenotazioni</Title1>
      {erroreAnnullamento && (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>{erroreAnnullamento.messaggio}</MessageBarBody>
        </MessageBar>
      )}
      {errore && <AvvisoErrore>{errore}</AvvisoErrore>}
      {richieste === null ? (
        <Spinner label="Caricamento delle prenotazioni" />
      ) : richieste.length === 0 ? (
        <StatoVuoto descrizione="Non hai richieste di prenotazione" />
      ) : (
        <>
          <section className={styles.sezione} aria-label="Prenotazioni attive">
            <Title2 as="h2">Attive</Title2>
            {gruppi.attive.length === 0 ? (
              <StatoVuoto descrizione="Nessuna prenotazione attiva" />
            ) : (
              <div className={styles.elenco}>
                {gruppi.attive.map((elemento) => (
                  <SchedaPrenotazione
                    key={elemento.id}
                    elemento={elemento}
                    annullabile={annullabile(elemento)}
                    inCorso={inCorsoId === elemento.id}
                    onAnnulla={() => setRichiestaDaAnnullare(elemento)}
                  />
                ))}
              </div>
            )}
          </section>
          <section className={styles.sezione} aria-label="Storico prenotazioni">
            <Title2 as="h2">Storico</Title2>
            {gruppi.storico.length === 0 ? (
              <StatoVuoto descrizione="Nessuna prenotazione nello storico" />
            ) : (
              <div className={styles.elenco}>
                {gruppi.storico.map((elemento) => (
                  <SchedaPrenotazione
                    key={elemento.id}
                    elemento={elemento}
                    annullabile={false}
                    inCorso={false}
                    onAnnulla={() => {}}
                  />
                ))}
              </div>
            )}
          </section>
        </>
      )}
      <ConfermaAzioneDialog
        aperto={richiestaDaAnnullare !== null}
        titolo="Conferma annullamento"
        messaggio={richiestaDaAnnullare
          ? `Vuoi annullare la prenotazione per ${richiestaDaAnnullare.viaggio.puntoPartenza} → ${richiestaDaAnnullare.viaggio.sede?.nome} del ${dataOraMostrata(richiestaDaAnnullare.viaggio.dataOraPartenza)}? Il posto tornerà disponibile.`
          : ''}
        etichettaConferma="Annulla prenotazione"
        etichettaInCorso="Annullamento…"
        inCorso={inCorsoId !== null}
        onConferma={confermaAnnullamento}
        onChiudi={chiudiDialog}
      />
    </section>
  );
}
