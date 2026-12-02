import { Text, makeStyles } from '@fluentui/react-components';
import BadgeStato from '../../components/BadgeStato.jsx';
import SchedaTragitto from '../../components/SchedaTragitto.jsx';

const useStyles = makeStyles({
  riga: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 'var(--spazio-2)',
  },
  azioni: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 'var(--spazio-2)',
  },
});

export default function SchedaViaggioPersonale({
  viaggio,
  stato,
  tipoStato = 'viaggio',
  ruolo,
  children,
  azioni,
}) {
  const styles = useStyles();
  return (
    <SchedaTragitto
      dataOraPartenza={viaggio.dataOraPartenza}
      partenza={viaggio.puntoPartenza}
      destinazione={viaggio.sede?.nome}
    >
      <div className={styles.riga}>
        <BadgeStato tipo={tipoStato} stato={stato} />
        <Text>{ruolo}</Text>
      </div>
      {children}
      {azioni && <div className={styles.azioni}>{azioni}</div>}
    </SchedaTragitto>
  );
}
