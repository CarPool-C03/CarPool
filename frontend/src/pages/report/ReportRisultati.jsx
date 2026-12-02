import {
  Card,
  MessageBar,
  MessageBarBody,
  Text,
  Title2,
  Title3,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import StatoVuoto from '../../components/StatoVuoto.jsx';
import { formattaData, meseMostrato } from './periodoReport.js';

const useStyles = makeStyles({
  risultati: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spazio-3)',
  },
  intestazione: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spazio-1)',
  },
  riferimento: { color: tokens.colorNeutralForeground2 },
  totali: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 12rem), 1fr))',
    gap: 'var(--spazio-3)',
  },
  totale: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spazio-1)',
    padding: 'var(--spazio-3)',
  },
  scheda: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spazio-3)',
    padding: 'clamp(1rem, 3vw, 1.5rem)',
  },
  contenitoreTabella: { overflowX: 'auto' },
  tabella: {
    width: '100%',
    minWidth: '36rem',
    borderCollapse: 'collapse',
    textAlign: 'left',
  },
  numero: {
    color: tokens.colorBrandForeground1,
    fontVariantNumeric: 'tabular-nums',
  },
  cella: {
    padding: 'clamp(0.25rem, 1.5vw, 0.75rem)',
    borderBottom: `1px solid ${tokens.colorNeutralStroke2}`,
  },
});

export default function ReportRisultati({ report, modificato, titoloRef }) {
  const styles = useStyles();
  const vuoto = report.mesi.length === 0;
  const metriche = [
    ['Viaggi condivisi', report.totali.viaggiCondivisi],
    ['Posti offerti', report.totali.postiOfferti],
    ['Passeggeri trasportati', report.totali.passeggeriTrasportati],
  ];

  return (
    <section
      className={styles.risultati}
      aria-label="Risultati del report"
      aria-live="polite"
    >
      <div className={styles.intestazione}>
        <Title2 as="h2" tabIndex={-1} ref={titoloRef}>
          Risultati del report
        </Title2>
        <Text className={styles.riferimento}>
          {report.sede.nome} · dal {formattaData(report.dal)} al {formattaData(report.al)}
        </Text>
      </div>
      {modificato && (
        <MessageBar intent="info">
          <MessageBarBody>
            I valori si riferiscono al report generato. Premi «Genera report» per aggiornarli.
          </MessageBarBody>
        </MessageBar>
      )}
      {vuoto ? (
        <StatoVuoto
          titolo="Nessun viaggio nel periodo"
          descrizione={report.avviso || 'Nel periodo non risultano viaggi condivisi.'}
        >
          <Text>
            Il report conta solo i viaggi conclusi: un viaggio risulta concluso 2
            ore dopo la partenza.
          </Text>
        </StatoVuoto>
      ) : (
        <>
          <Title2 as="h2">Totali</Title2>
          <section className={styles.totali} aria-label="Totali del report">
            {metriche.map(([etichetta, valore]) => (
              <Card key={etichetta} className={styles.totale}>
                <Title3 as="h3">{etichetta}</Title3>
                <Text size={800} weight="bold" className={styles.numero}>{valore}</Text>
                <Text>Nel periodo selezionato</Text>
              </Card>
            ))}
          </section>
          <Card className={styles.scheda}>
            <Title2 as="h2">Report per mese</Title2>
            <div className={styles.contenitoreTabella}>
              <table className={styles.tabella} aria-label="Report mensile">
                <thead>
                  <tr>
                    {['Mese', 'Viaggi condivisi', 'Posti offerti', 'Passeggeri trasportati'].map((titolo) => (
                      <th className={styles.cella} key={titolo} scope="col">{titolo}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {report.mesi.map((mese) => (
                    <tr key={mese.mese}>
                      <td className={styles.cella}>{meseMostrato(mese.mese)}</td>
                      <td className={styles.cella}>{mese.viaggiCondivisi}</td>
                      <td className={styles.cella}>{mese.postiOfferti}</td>
                      <td className={styles.cella}>{mese.passeggeriTrasportati}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </section>
  );
}
