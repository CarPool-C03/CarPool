import { Button, Text, makeStyles, tokens } from '@fluentui/react-components';
import BadgeStato from '../../components/BadgeStato.jsx';
import SchedaTragitto from '../../components/SchedaTragitto.jsx';

const useStyles = makeStyles({
  annulla: {
    color: tokens.colorStatusDangerForeground1,
    borderTopColor: tokens.colorStatusDangerBorder1,
    borderRightColor: tokens.colorStatusDangerBorder1,
    borderBottomColor: tokens.colorStatusDangerBorder1,
    borderLeftColor: tokens.colorStatusDangerBorder1,
    alignSelf: 'flex-start',
  },
});

export default function SchedaPrenotazione({
  elemento,
  annullabile,
  inCorso,
  onAnnulla,
}) {
  const styles = useStyles();
  return (
    <SchedaTragitto
      dataOraPartenza={elemento.viaggio.dataOraPartenza}
      partenza={elemento.viaggio.puntoPartenza}
      destinazione={elemento.viaggio.sede?.nome}
    >
      <BadgeStato stato={elemento.stato} />
      <Text>
        Con {elemento.viaggio.conducente.nome} {elemento.viaggio.conducente.cognome}
      </Text>
      {annullabile && (
        <Button
          appearance="outline"
          className={styles.annulla}
          disabled={inCorso}
          onClick={onAnnulla}
        >
          {inCorso ? 'Annullamento…' : 'Annulla prenotazione'}
        </Button>
      )}
    </SchedaTragitto>
  );
}
