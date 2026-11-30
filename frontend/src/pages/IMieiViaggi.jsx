import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  MessageBar,
  MessageBarBody,
  Spinner,
  Text,
  Title1,
  Title3,
  makeStyles,
} from '@fluentui/react-components';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ErroreApi, richiesta } from '../api/client.js';
import { dataOraMostrata } from './ricercaUtilita.js';

const useStyles = makeStyles({
  pagina: { display: 'flex', flexDirection: 'column', gap: '16px' },
  sezione: { display: 'flex', flexDirection: 'column', gap: '8px' },
  statoVuoto: { padding: '20px' },
  elenco: { display: 'flex', flexDirection: 'column', gap: '12px' },
  scheda: { display: 'flex', flexDirection: 'column', gap: '10px', padding: '20px' },
  azioni: { display: 'flex', flexWrap: 'wrap', gap: '10px' },
  cancella: {
    color: 'var(--colorPaletteRedForeground1)',
    borderTopColor: 'var(--colorPaletteRedBorderActive)',
    borderRightColor: 'var(--colorPaletteRedBorderActive)',
    borderBottomColor: 'var(--colorPaletteRedBorderActive)',
    borderLeftColor: 'var(--colorPaletteRedBorderActive)',
  },
});

function SchedeViaggi({ titolo, viaggi, cancella, eliminazioneId }) {
  const styles = useStyles();
  const navigate = useNavigate();
  return (
    <section className={styles.sezione} aria-label={titolo}>
      <Title3 as="h2">{titolo}</Title3>
      {viaggi.length === 0 ? <Card className={styles.statoVuoto}><Text>Nessun viaggio</Text></Card> : (
        <div className={styles.elenco}>
          {viaggi.map((viaggio) => {
            const richiesteAccettate = viaggio.richieste.some(
              (elemento) => elemento.stato === 'Accettata',
            );
            const richiesteInAttesa = viaggio.richieste.filter(
              (elemento) => elemento.stato === 'InAttesa',
            ).length;
            const attivo = viaggio.stato === 'Attivo';
            return (
              <Card className={styles.scheda} key={viaggio.id}>
                <Text weight="semibold">
                  {viaggio.puntoPartenza} → {viaggio.sede.nome}
                </Text>
                <Text>{dataOraMostrata(viaggio.dataOraPartenza)}</Text>
                <Text>Posti disponibili: {viaggio.postiDisponibili}</Text>
                <Text>Richieste in attesa: {richiesteInAttesa}</Text>
                {!attivo && <Badge>{viaggio.stato}</Badge>}
                <div className={styles.azioni}>
                  <Button
                    appearance="primary"
                    onClick={() => navigate(`/miei-viaggi/${viaggio.id}/richieste`)}
                  >
                    Richieste ricevute
                  </Button>
                  {attivo && (
                    <>
                      <Button
                        appearance="secondary"
                        disabled={richiesteAccettate}
                        aria-label={richiesteAccettate ? 'Modifica disattivato con richieste accettate' : undefined}
                        onClick={() => navigate(`/miei-viaggi/${viaggio.id}/modifica`)}
                      >
                        Modifica
                      </Button>
                      <Button
                        appearance="outline"
                        className={styles.cancella}
                        disabled={eliminazioneId !== null}
                        onClick={() => cancella(viaggio)}
                      >
                        Cancella
                      </Button>
                    </>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function IMieiViaggi() {
  const styles = useStyles();
  const [viaggi, setViaggi] = useState(null);
  const [errore, setErrore] = useState('');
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
        if (attivo) setErrore({
          messaggio: erroreCaricamento.message,
          api: erroreCaricamento instanceof ErroreApi,
        });
      });
    return () => { attivo = false; };
  }, []);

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

  return (
    <section className={styles.pagina}>
      <Title1 as="h1">I miei viaggi</Title1>
      {errore?.api ? (
        <MessageBar intent="error" role="alert"><MessageBarBody>{errore.messaggio}</MessageBarBody></MessageBar>
      ) : errore && <Text role="alert">{errore.messaggio}</Text>}
      {viaggi === null ? <Spinner label="Caricamento dei viaggi" /> : (
        <>
          <Button appearance="primary" as={Link} to="/viaggi/nuovo">
            Pubblica un viaggio
          </Button>
          <SchedeViaggi titolo="Attivi" viaggi={viaggi.attivi} cancella={cancella} eliminazioneId={eliminazioneId} />
          <SchedeViaggi titolo="Conclusi" viaggi={viaggi.conclusi} cancella={cancella} eliminazioneId={eliminazioneId} />
        </>
      )}
      <Dialog
        open={viaggioDaCancellare !== null}
        onOpenChange={(_, dati) => {
          if (!dati.open) chiudiDialog();
        }}
      >
        <DialogSurface>
          <DialogBody>
            <DialogTitle>Conferma cancellazione</DialogTitle>
            <DialogContent>Vuoi cancellare questo viaggio?</DialogContent>
            <DialogActions>
              <Button onClick={chiudiDialog} disabled={eliminazioneId !== null}>
                Annulla
              </Button>
              <Button
                appearance="primary"
                onClick={confermaCancellazione}
                disabled={eliminazioneId !== null}
              >
                {eliminazioneId !== null ? 'Cancellazione…' : 'Conferma'}
              </Button>
            </DialogActions>
          </DialogBody>
        </DialogSurface>
      </Dialog>
    </section>
  );
}
