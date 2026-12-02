import { Text, Title1, makeStyles, tokens } from '@fluentui/react-components';
import BadgeStato from './BadgeStato.jsx';

const useStyles = makeStyles({
  intestazione: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 'var(--spazio-3)',
  },
  testi: { display: 'grid', gap: 'var(--spazio-1)' },
  sottotitolo: { color: tokens.colorNeutralForeground2 },
});

export default function IntestazionePagina({
  titolo,
  sottotitolo,
  stato,
  tipoStato = 'viaggio',
}) {
  const styles = useStyles();
  return (
    <header className={styles.intestazione}>
      <div className={styles.testi}>
        <Title1 as="h1">{titolo}</Title1>
        {sottotitolo && <Text className={styles.sottotitolo}>{sottotitolo}</Text>}
      </div>
      {stato && <BadgeStato tipo={tipoStato} stato={stato} />}
    </header>
  );
}
