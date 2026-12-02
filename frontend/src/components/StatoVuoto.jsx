import { Card, Text, Title3, makeStyles } from '@fluentui/react-components';

const useStyles = makeStyles({
  statoVuoto: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 'var(--spazio-2)',
    padding: 'var(--spazio-4)',
  },
});

export default function StatoVuoto({ titolo, descrizione, children }) {
  const styles = useStyles();
  return (
    <Card className={styles.statoVuoto}>
      {titolo && <Title3 as="h2">{titolo}</Title3>}
      {descrizione && <Text>{descrizione}</Text>}
      {children}
    </Card>
  );
}
