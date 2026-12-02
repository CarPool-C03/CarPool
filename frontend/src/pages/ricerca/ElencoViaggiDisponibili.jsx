import {
  Button,
  Card,
  Link,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
  Title2,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { Link as RouterLink } from 'react-router';
import AvvisoErrore from '../../components/AvvisoErrore.jsx';
import StatoVuoto from '../../components/StatoVuoto.jsx';
import { dataMostrata, orarioMostrato } from '../ricercaUtilita.js';

const useStyles = makeStyles({
  sezione: { display: 'grid', gap: 'var(--spazio-3)' },
  tabella: { overflowX: 'auto' },
  avviso: { color: tokens.colorNeutralForeground2 },
  paginazione: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 'var(--spazio-3)',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});

function righeTabella(viaggi) {
  return viaggi.map((viaggio) => (
    <TableRow key={viaggio.id}>
      <TableCell>{viaggio.puntoPartenza}</TableCell>
      <TableCell>{viaggio.sede.nome}</TableCell>
      <TableCell>{dataMostrata(viaggio.dataOraPartenza)}</TableCell>
      <TableCell>{orarioMostrato(viaggio.dataOraPartenza)}</TableCell>
      <TableCell>
        <Link as={RouterLink} to={`/viaggi/${viaggio.id}`}>Dettaglio viaggio</Link>
      </TableCell>
    </TableRow>
  ));
}

export default function ElencoViaggiDisponibili({
  viaggi,
  pagina,
  totale,
  dimensionePagina,
  caricamento,
  errore,
  onPagina,
}) {
  const styles = useStyles();
  const pagine = Math.max(1, Math.ceil(totale / dimensionePagina));
  const vuoto = !caricamento && !errore && viaggi.length === 0;

  return (
    <section className={styles.sezione} aria-labelledby="titolo-viaggi-disponibili">
      <Title2 as="h2" id="titolo-viaggi-disponibili">Tutti i viaggi disponibili</Title2>
      {errore && <AvvisoErrore>{errore}</AvvisoErrore>}
      {caricamento && (
        <div aria-live="polite">
          <Spinner size="tiny" label="Caricamento viaggi disponibili…" />
        </div>
      )}
      {vuoto && (
        <StatoVuoto
          titolo="Nessun viaggio disponibile"
          descrizione="Al momento non ci sono viaggi disponibili nella tua organizzazione."
        />
      )}
      {!caricamento && !errore && viaggi.length > 0 && (
        <Card className={styles.tabella}>
          <Table size="small" aria-label="Tutti i viaggi disponibili">
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Zona di partenza</TableHeaderCell>
                <TableHeaderCell>Sede</TableHeaderCell>
                <TableHeaderCell>Data</TableHeaderCell>
                <TableHeaderCell>Orario</TableHeaderCell>
                <TableHeaderCell>Azione</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>{righeTabella(viaggi)}</TableBody>
          </Table>
        </Card>
      )}
      {!caricamento && !errore && !vuoto && (
        <nav className={styles.paginazione} aria-label="Paginazione viaggi disponibili">
          <Button disabled={pagina <= 1} onClick={() => onPagina(pagina - 1)}>
            Precedente
          </Button>
          <Text aria-live="polite">Pagina {pagina} di {pagine}</Text>
          <Button disabled={pagina >= pagine} onClick={() => onPagina(pagina + 1)}>
            Successiva
          </Button>
        </nav>
      )}
      {caricamento && <Text className={styles.avviso}>Caricamento in corso…</Text>}
    </section>
  );
}
