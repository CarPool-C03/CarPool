import {
  Badge,
  Button,
  Card,
  MessageBar,
  MessageBarBody,
  Text,
  Title2,
  makeStyles,
} from '@fluentui/react-components';
import { contributoMostrato, dataOraMostrata } from './ricercaUtilita.js';

const useStyles = makeStyles({
  scheda: {
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    padding: '24px',
    maxWidth: '720px',
  },
  dati: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '14px 20px',
  },
  dato: { display: 'flex', flexDirection: 'column', gap: '4px' },
  badge: { alignSelf: 'flex-start' },
  pulsante: { alignSelf: 'flex-start' },
});

const ETICHETTE_STATO = {
  InAttesa: 'In attesa',
  Accettata: 'Accettata',
  Rifiutata: 'Rifiutata',
  Annullata: 'Annullata',
  Completata: 'Completata',
};

function coloreStato(stato) {
  if (stato === 'InAttesa') return 'warning';
  if (stato === 'Accettata' || stato === 'Completata') return 'success';
  return 'subtle';
}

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
}) {
  const styles = useStyles();

  return (
    <Card className={styles.scheda}>
      <Title2 as="h2">{viaggio.puntoPartenza} → {viaggio.sede?.nome}</Title2>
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
          color={coloreStato(richiestaAttiva.stato)}
        >
          {ETICHETTE_STATO[richiestaAttiva.stato] ?? richiestaAttiva.stato}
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
    </Card>
  );
}
