import { Button, Text, Title1, makeStyles } from '@fluentui/react-components';
import { Link } from 'react-router';

const useStyles = makeStyles({
  pagina: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 'var(--spazio-3)',
  },
});

export default function PaginaNonTrovata() {
  const styles = useStyles();
  return (
    <section className={styles.pagina}>
      <Title1 as="h1">Pagina non trovata</Title1>
      <Text>La pagina che cerchi non esiste o non è più disponibile.</Text>
      <Button as={Link} to="/" appearance="primary">
        Torna alla home
      </Button>
    </section>
  );
}
