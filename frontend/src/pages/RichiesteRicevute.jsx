import {
  Badge,
  Button,
  Card,
  MessageBar,
  MessageBarBody,
  Spinner,
  Text,
  Title1,
  makeStyles,
} from '@fluentui/react-components';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { richiesta } from '../api/client.js';
import ConfermaAzioneDialog from '../components/ConfermaAzioneDialog.jsx';
import { coloreRichiesta, etichettaRichiesta } from '../comune/stati.js';
import { dataOraMostrata } from './ricercaUtilita.js';

const useStyles = makeStyles({
  pagina: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-4)' },
  scheda: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-2)', padding: 'var(--spazio-4)' },
  elenco: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-2)' },
  badge: { alignSelf: 'flex-start' },
  azioni: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--spazio-2)' },
  statoVuoto: { padding: 'var(--spazio-4)' },
});

export default function RichiesteRicevute() {
  const styles = useStyles();
  const { id } = useParams();
  const [viaggio, setViaggio] = useState(null);
  const [errore, setErrore] = useState(null);
  const [caricamento, setCaricamento] = useState(true);
  const [erroreRisposta, setErroreRisposta] = useState('');
  const [rispostaInCorso, setRispostaInCorso] = useState(null);
  const [richiestaDaRifiutare, setRichiestaDaRifiutare] = useState(null);

  useEffect(() => {
    let attivo = true;
    richiesta('/api/viaggi/miei').then((elenco) => {
      const trovato = [...elenco.attivi, ...elenco.conclusi]
        .find((elemento) => elemento.id === Number(id));
      if (!trovato) throw new Error('Viaggio non trovato');
      if (attivo) setViaggio(trovato);
    }).catch((erroreCaricamento) => {
      if (attivo) setErrore(erroreCaricamento.message);
    }).finally(() => {
      if (attivo) setCaricamento(false);
    });
    return () => { attivo = false; };
  }, [id]);

  async function rispondi(elemento, azione) {
    setErroreRisposta('');
    setRispostaInCorso({ id: elemento.id, azione });
    try {
      const esito = await richiesta(`/api/richieste/${elemento.id}/${azione}`, {
        metodo: 'POST',
      });
      setViaggio((corrente) => ({
        ...corrente,
        postiDisponibili: esito.postiDisponibili ?? corrente.postiDisponibili,
        richieste: corrente.richieste.map((richiestaCorrente) => (
          richiestaCorrente.id === elemento.id
            ? { ...richiestaCorrente, stato: esito.stato }
            : richiestaCorrente
        )),
      }));
    } catch (erroreRispostaApi) {
      setErroreRisposta(erroreRispostaApi.message);
    } finally {
      setRispostaInCorso(null);
    }
  }

  async function confermaRifiuto() {
    const corrente = richiestaDaRifiutare;
    if (!corrente) return;
    await rispondi(corrente, 'rifiuta');
    setRichiestaDaRifiutare(null);
  }

  const postiEsauriti = viaggio?.postiDisponibili === 0;

  return (
    <section className={styles.pagina}>
      <Title1 as="h1">Richieste ricevute</Title1>
      {errore && (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>
            {errore}{' '}
            <Link to="/miei-viaggi">Torna ai miei viaggi</Link>
          </MessageBarBody>
        </MessageBar>
      )}
      {erroreRisposta && (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>{erroreRisposta}</MessageBarBody>
        </MessageBar>
      )}
      {caricamento ? <Spinner label="Caricamento richieste" /> : viaggio && (
        <>
          <Card className={styles.scheda}>
            <Text weight="semibold">{viaggio.puntoPartenza} → {viaggio.sede.nome}</Text>
            <Badge className={styles.badge}>Posti residui: {viaggio.postiDisponibili}</Badge>
            <Text>{dataOraMostrata(viaggio.dataOraPartenza)} · Conducente: {viaggio.conducente.nome} {viaggio.conducente.cognome}</Text>
            <Text size={200}>La conferma è possibile solo per un viaggio attivo con posti residui.</Text>
          </Card>
          <div className={styles.elenco} aria-label="Elenco richieste">
            {viaggio.richieste.map((elemento) => {
              const azioneInCorso = rispostaInCorso?.id === elemento.id
                ? rispostaInCorso.azione
                : null;
              return (
                <Card className={styles.scheda} key={elemento.id}>
                  <Text>{elemento.passeggero.nome} {elemento.passeggero.cognome}</Text>
                  <Badge
                    className={styles.badge}
                    appearance="filled"
                    color={coloreRichiesta(elemento.stato)}
                  >
                    Stato: {etichettaRichiesta(elemento.stato)}
                  </Badge>
                  {elemento.stato === 'InAttesa' && (
                    <div
                      className={styles.azioni}
                      role="group"
                      aria-label={`Azioni per ${elemento.passeggero.nome} ${elemento.passeggero.cognome}`}
                    >
                      <Button
                        appearance="primary"
                        onClick={() => rispondi(elemento, 'accetta')}
                        disabled={
                          rispostaInCorso !== null
                          || viaggio.stato !== 'Attivo'
                          || postiEsauriti
                        }
                      >
                        {azioneInCorso === 'accetta' ? 'Risposta…' : 'Accetta'}
                      </Button>
                      <Button
                        appearance="secondary"
                        onClick={() => setRichiestaDaRifiutare(elemento)}
                        disabled={rispostaInCorso !== null || viaggio.stato !== 'Attivo'}
                      >
                        {azioneInCorso === 'rifiuta' ? 'Risposta…' : 'Rifiuta'}
                      </Button>
                      {postiEsauriti && <Text size={200}>Posti esauriti</Text>}
                    </div>
                  )}
                </Card>
              );
            })}
            {viaggio.richieste.length === 0 && (
              <Card className={styles.statoVuoto}><Text>Nessuna richiesta ricevuta</Text></Card>
            )}
          </div>
        </>
      )}
      <Button appearance="secondary" as={Link} to="/miei-viaggi">
        I miei viaggi
      </Button>
      <ConfermaAzioneDialog
        aperto={richiestaDaRifiutare !== null}
        titolo="Conferma rifiuto"
        messaggio={richiestaDaRifiutare
          ? `Vuoi rifiutare la richiesta di ${richiestaDaRifiutare.passeggero.nome} ${richiestaDaRifiutare.passeggero.cognome}?`
          : ''}
        etichettaConferma="Rifiuta richiesta"
        etichettaInCorso="Risposta…"
        inCorso={rispostaInCorso?.azione === 'rifiuta'}
        onConferma={confermaRifiuto}
        onChiudi={() => {
          if (rispostaInCorso === null) setRichiestaDaRifiutare(null);
        }}
      />
    </section>
  );
}
