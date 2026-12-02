import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  makeStyles,
  tokens,
} from '@fluentui/react-components';

const useStyles = makeStyles({
  conferma: {
    color: tokens.colorStatusDangerForeground1,
    borderTopColor: tokens.colorStatusDangerBorder1,
    borderRightColor: tokens.colorStatusDangerBorder1,
    borderBottomColor: tokens.colorStatusDangerBorder1,
    borderLeftColor: tokens.colorStatusDangerBorder1,
  },
});

export default function ConfermaAzioneDialog({
  aperto,
  titolo,
  messaggio,
  etichettaConferma = 'Conferma',
  etichettaInCorso = 'Attendere…',
  inCorso = false,
  onConferma,
  onChiudi,
}) {
  const styles = useStyles();
  return (
    <Dialog
      open={aperto}
      onOpenChange={(_, dati) => {
        if (!dati.open) onChiudi();
      }}
    >
      <DialogSurface>
        <DialogBody>
          <DialogTitle>{titolo}</DialogTitle>
          <DialogContent>{messaggio}</DialogContent>
          <DialogActions>
            <Button onClick={onChiudi} disabled={inCorso}>
              Annulla
            </Button>
            <Button
              appearance="primary"
              className={styles.conferma}
              onClick={onConferma}
              disabled={inCorso}
            >
              {inCorso ? etichettaInCorso : etichettaConferma}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
