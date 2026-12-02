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
import { useState } from 'react';
import { Link } from 'react-router';
import AvvisoErrore from '../../components/AvvisoErrore.jsx';
import ConfermaAzioneDialog from '../../components/ConfermaAzioneDialog.jsx';
import StatoVuoto from '../../components/StatoVuoto.jsx';
import { useAnnullaRichiesta } from '../prenotazioni/useAnnullaRichiesta.js';
import { dataOraMostrata } from '../ricercaUtilita.js';
import SchedaViaggioPersonale from './SchedaViaggioPersonale.jsx';
import { raggruppaRichieste } from './raggruppaRichieste.js';

const useStyles = makeStyles({
  sezione: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-2)' },
  elenco: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-3)' },
  annulla: {
    color: tokens.colorStatusDangerForeground1,
    borderTopColor: tokens.colorStatusDangerBorder1,
    borderRightColor: tokens.colorStatusDangerBorder1,
    borderBottomColor: tokens.colorStatusDangerBorder1,
    borderLeftColor: tokens.colorStatusDangerBorder1,
  },
});

export default function ViaggiPasseggero({
  richieste,
  errore,
  onRicarica,
  onAggiorna,
}) {
  const styles = useStyles();
  const [daAnnullare, setDaAnnullare] = useState(null);
  const { annulla, inCorsoId, errore: erroreAnnullamento } = useAnnullaRichiesta({
    onAnnullata: (aggiornata) => onAggiorna?.(aggiornata.id, aggiornata.stato),
    onErrore: (dettaglio) => {
      if (dettaglio.stato === 409) onRicarica?.();
    },
  });

  async function confermaAnnullamento() {
    if (!daAnnullare) return;
    await annulla(daAnnullare);
    setDaAnnullare(null);
  }

  function chiudiDialog() {
    if (inCorsoId === null) setDaAnnullare(null);
  }

  if (errore) return <AvvisoErrore>{errore}</AvvisoErrore>;
  if (richieste === null) return <Spinner label="Caricamento delle prenotazioni" />;

  const gruppi = raggruppaRichieste(richieste);
  const vuoto = gruppi.inProgramma.length === 0 &&
    gruppi.inAttesa.length === 0 &&
    gruppi.completati.length === 0;

  function azioniPer(elemento, conDettaglio, conValutazione) {
    return (
      <>
        {conDettaglio && (
          <Button
            as={Link}
            to={`/viaggi/${elemento.viaggio.id}`}
            appearance="secondary"
          >
            Dettaglio viaggio
          </Button>
        )}
        {(conDettaglio || elemento.stato === 'InAttesa') && (
          <Button
            appearance="outline"
            className={styles.annulla}
            disabled={inCorsoId !== null}
            onClick={() => setDaAnnullare(elemento)}
          >
            {inCorsoId === elemento.id ? 'Annullamento…' : 'Annulla prenotazione'}
          </Button>
        )}
        {conValutazione && (
          <Button as={Link} to="/valutazioni" appearance="secondary">
            Valuta il conducente
          </Button>
        )}
      </>
    );
  }

  function scheda(elemento, conDettaglio, conValutazione) {
    return (
      <SchedaViaggioPersonale
        key={elemento.id}
        viaggio={elemento.viaggio}
        stato={elemento.stato}
        tipoStato="richiesta"
        ruolo="Passeggero"
        azioni={azioniPer(elemento, conDettaglio, conValutazione)}
      >
        <Text>
          Con {elemento.viaggio.conducente?.nome} {elemento.viaggio.conducente?.cognome}
        </Text>
      </SchedaViaggioPersonale>
    );
  }

  return (
    <section className={styles.sezione}>
      {erroreAnnullamento && (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>{erroreAnnullamento.messaggio}</MessageBarBody>
        </MessageBar>
      )}
      {vuoto ? (
        <StatoVuoto descrizione="Nessun viaggio come passeggero" />
      ) : (
        <>
          {gruppi.inProgramma.length > 0 && (
            <section className={styles.sezione} aria-label="In programma">
              <Title3 as="h2">In programma</Title3>
              <div className={styles.elenco}>
                {gruppi.inProgramma.map((elemento) => scheda(elemento, true, false))}
              </div>
            </section>
          )}
          {gruppi.inAttesa.length > 0 && (
            <section className={styles.sezione} aria-label="In attesa di risposta">
              <Title3 as="h2">In attesa di risposta</Title3>
              <div className={styles.elenco}>
                {gruppi.inAttesa.map((elemento) => scheda(elemento, false, false))}
              </div>
            </section>
          )}
          {gruppi.completati.length > 0 && (
            <section className={styles.sezione} aria-label="Completati">
              <Title3 as="h2">Completati</Title3>
              <div className={styles.elenco}>
                {gruppi.completati.map((elemento) => scheda(elemento, false, true))}
              </div>
            </section>
          )}
        </>
      )}
      <ConfermaAzioneDialog
        aperto={daAnnullare !== null}
        titolo="Conferma annullamento"
        messaggio={daAnnullare
          ? `Vuoi annullare la prenotazione per ${daAnnullare.viaggio.puntoPartenza} → ${daAnnullare.viaggio.sede?.nome} del ${dataOraMostrata(daAnnullare.viaggio.dataOraPartenza)}? Il posto tornerà disponibile.`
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
