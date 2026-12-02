import {
  Badge,
  Button,
  Card,
  MessageBar,
  MessageBarBody,
  Text,
  Title2,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { useState } from 'react';
import ConfermaAzioneDialog from '../components/ConfermaAzioneDialog.jsx';
import { coloreRichiesta, etichettaRichiesta } from '../comune/stati.js';
import { contributoMostrato, dataOraMostrata } from './ricercaUtilita.js';

const useStyles = makeStyles({
  scheda: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spazio-3)',
    padding: 'var(--spazio-4)',
    maxWidth: '720px',
  },
  dati: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: 'var(--spazio-2) var(--spazio-3)',
  },
  dato: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-1)' },
  badge: { alignSelf: 'flex-start' },
  pulsante: { alignSelf: 'flex-start' },
  azioni: { display: 'flex', flexWrap: 'wrap', gap: 'var(--spazio-2)', marginTop: 'var(--spazio-2)' },
  annulla: {
    color: tokens.colorStatusDangerForeground1,
    borderTopColor: tokens.colorStatusDangerBorder1,
    borderRightColor: tokens.colorStatusDangerBorder1,
    borderBottomColor: tokens.colorStatusDangerBorder1,
    borderLeftColor: tokens.colorStatusDangerBorder1,
    alignSelf: 'flex-start',
  },
});

function Dato({ className, etichetta, valore }) {
  return (
    <div className={className}>
      <Text size={200} weight="semibold">{etichetta}</Text>
      <Text>{valore}</Text>
    </div>
  );
}

export default function SchedaDettaglioViaggio({
  viaggio,
  richiestaAttiva,
  errore,
  mostraPulsante,
  invio,
  onRichiediPosto,
  onAnnulla,
  annullamentoInCorso,
  viaggioProprio,
  onGestisciRichieste,
  onModifica,
}) {
  const styles = useStyles();
  const [confermaAnnulla, setConfermaAnnulla] = useState(false);

  async function confermaAnnullamento() {
    await onAnnulla?.();
    setConfermaAnnulla(false);
  }

  return (
    <Card className={styles.scheda}>
      <Title2 as="h2">{viaggio.puntoPartenza} → {viaggio.sede?.nome}</Title2>
      {viaggioProprio && (
        <MessageBar intent="info">
          <MessageBarBody>
            <Text>Sei il conducente di questo viaggio</Text>
            <div className={styles.azioni}>
              <Button appearance="primary" onClick={onGestisciRichieste}>
                Gestisci richieste
              </Button>
              <Button appearance="secondary" onClick={onModifica}>
                Modifica
              </Button>
            </div>
          </MessageBarBody>
        </MessageBar>
      )}
      <div className={styles.dati}>
        <Dato className={styles.dato} etichetta="Data e ora" valore={dataOraMostrata(viaggio.dataOraPartenza)} />
        <Dato
          className={styles.dato}
          etichetta="Conducente"
          valore={`${viaggio.conducente.nome} ${viaggio.conducente.cognome}`}
        />
        <Dato className={styles.dato} etichetta="Posti disponibili" valore={viaggio.postiDisponibili} />
        <Dato
          className={styles.dato}
          etichetta="Contributo"
          valore={contributoMostrato(viaggio.contributoIndicativoEuro)}
        />
        <div className={styles.dato}>
          <Text size={200} weight="semibold">Stato</Text>
          <Badge
            className={styles.badge}
            appearance="filled"
            color={viaggio.stato === 'Attivo' ? 'success' : 'informative'}
          >
            {viaggio.stato}
          </Badge>
        </div>
      </div>
      {richiestaAttiva && (
        <Badge
          className={styles.badge}
          appearance="filled"
          color={coloreRichiesta(richiestaAttiva.stato)}
        >
          {etichettaRichiesta(richiestaAttiva.stato)}
        </Badge>
      )}
      {errore && (
        <MessageBar intent="error" role="alert">
          <MessageBarBody>{errore}</MessageBarBody>
        </MessageBar>
      )}
      {mostraPulsante && (
        <Button
          className={styles.pulsante}
          appearance="primary"
          disabled={invio}
          onClick={onRichiediPosto}
        >
          {invio ? 'Invio…' : 'Richiedi posto'}
        </Button>
      )}
      {richiestaAttiva && viaggio.stato !== 'Concluso' && (
        <Button
          className={styles.annulla}
          appearance="outline"
          disabled={annullamentoInCorso}
          onClick={() => setConfermaAnnulla(true)}
        >
          {annullamentoInCorso ? 'Annullamento…' : 'Annulla prenotazione'}
        </Button>
      )}
      <ConfermaAzioneDialog
        aperto={confermaAnnulla}
        titolo="Conferma annullamento"
        messaggio={`Vuoi annullare la prenotazione per ${viaggio.puntoPartenza} → ${viaggio.sede?.nome} del ${dataOraMostrata(viaggio.dataOraPartenza)}? Il posto tornerà disponibile.`}
        etichettaConferma="Annulla prenotazione"
        etichettaInCorso="Annullamento…"
        inCorso={annullamentoInCorso}
        onConferma={confermaAnnullamento}
        onChiudi={() => {
          if (!annullamentoInCorso) setConfermaAnnulla(false);
        }}
      />
    </Card>
  );
}
