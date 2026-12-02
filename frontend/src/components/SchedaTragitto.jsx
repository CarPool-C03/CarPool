import { Card, Text, makeStyles } from '@fluentui/react-components';
import { dataOraMostrata } from '../pages/ricercaUtilita.js';

const useStyles = makeStyles({
  scheda: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: 'var(--spazio-2)',
    padding: 'var(--spazio-4)',
  },
  tragitto: { display: 'grid', gap: 'var(--spazio-1)' },
});

export default function SchedaTragitto({
  dataOraPartenza,
  partenza,
  destinazione,
  children,
}) {
  const styles = useStyles();
  return (
    <Card as="article" className={styles.scheda}>
      <div className={styles.tragitto}>
        <Text as="time" dateTime={dataOraPartenza}>
          {dataOraMostrata(dataOraPartenza)}
        </Text>
        <Text weight="semibold">
          {partenza} → {destinazione}
        </Text>
      </div>
      {children}
    </Card>
  );
}
