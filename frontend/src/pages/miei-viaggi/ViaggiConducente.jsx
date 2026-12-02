import {
  Button,
  MessageBar,
  MessageBarBody,
  Spinner,
  Text,
  Title3,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { Link, useNavigate } from 'react-router';
import AvvisoErrore from '../../components/AvvisoErrore.jsx';
import ConfermaAzioneDialog from '../../components/ConfermaAzioneDialog.jsx';
import StatoVuoto from '../../components/StatoVuoto.jsx';
import SchedaViaggioPersonale from './SchedaViaggioPersonale.jsx';

const useStyles = makeStyles({
  sezione: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-2)' },
  elenco: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-3)' },
  cancella: {
    color: tokens.colorStatusDangerForeground1,
    borderTopColor: tokens.colorStatusDangerBorder1,
    borderRightColor: tokens.colorStatusDangerBorder1,
    borderBottomColor: tokens.colorStatusDangerBorder1,
    borderLeftColor: tokens.colorStatusDangerBorder1,
  },
});

function SezioneViaggi({ titolo, viaggi, cancella, eliminazioneId }) {
  const styles = useStyles();
  const navigate = useNavigate();
  return (
    <section className={styles.sezione} aria-label={titolo}>
      <Title3 as="h2">{titolo}</Title3>
      {viaggi.length === 0 ? (
        <StatoVuoto descrizione="Nessun viaggio" />
      ) : (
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
              <SchedaViaggioPersonale
                key={viaggio.id}
                viaggio={viaggio}
                stato={viaggio.stato}
                ruolo="Conducente"
                azioni={(
                  <>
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
                          aria-describedby={richiesteAccettate
                            ? `motivo-modifica-${viaggio.id}`
                            : undefined}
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
                  </>
                )}
              >
                <div>Posti disponibili: {viaggio.postiDisponibili}</div>
                <div>Richieste in attesa: {richiesteInAttesa}</div>
                {richiesteAccettate && (
                  <Text id={`motivo-modifica-${viaggio.id}`} size={200}>
                    Non modificabile: ci sono prenotazioni accettate.
                  </Text>
                )}
              </SchedaViaggioPersonale>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function ViaggiConducente({
  viaggi,
  errore,
  eliminazioneId,
  viaggioDaCancellare,
  cancella,
  confermaCancellazione,
  chiudiDialog,
}) {
  const styles = useStyles();
  return (
    <section className={styles.sezione}>
      {errore?.api ? (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>{errore.messaggio}</MessageBarBody>
        </MessageBar>
      ) : errore && <AvvisoErrore>{errore.messaggio}</AvvisoErrore>}
      {viaggi === null ? (
        !errore && <Spinner label="Caricamento dei viaggi" />
      ) : (
        <>
          <Button appearance="primary" as={Link} to="/viaggi/nuovo">
            Pubblica un viaggio
          </Button>
          <SezioneViaggi
            titolo="Attivi"
            viaggi={viaggi.attivi}
            cancella={cancella}
            eliminazioneId={eliminazioneId}
          />
          <SezioneViaggi
            titolo="Conclusi"
            viaggi={viaggi.conclusi}
            cancella={cancella}
            eliminazioneId={eliminazioneId}
          />
        </>
      )}
      <ConfermaAzioneDialog
        aperto={viaggioDaCancellare !== null}
        titolo="Conferma cancellazione"
        messaggio="Vuoi cancellare questo viaggio?"
        etichettaInCorso="Cancellazione…"
        inCorso={eliminazioneId !== null}
        onConferma={confermaCancellazione}
        onChiudi={chiudiDialog}
      />
    </section>
  );
}
