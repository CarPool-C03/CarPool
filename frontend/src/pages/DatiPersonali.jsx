import { Text, Title2, makeStyles } from '@fluentui/react-components';
import EliminaAccountDialog from '../components/EliminaAccountDialog.jsx';

const useStyles = makeStyles({
  sezione: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-3)' },
  dati: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 11rem), 1fr))',
    gap: 'var(--spazio-3)',
  },
  dato: { display: 'flex', flexDirection: 'column', gap: '4px' },
});

function Dato({ styles, etichetta, valore }) {
  return (
    <div className={styles.dato}>
      <Text weight="semibold">{etichetta}</Text>
      <Text>{valore || '—'}</Text>
    </div>
  );
}

export default function DatiPersonali({ profilo }) {
  const styles = useStyles();
  return (
    <>
      <section className={styles.sezione}>
        <Title2 as="h2">Dati personali</Title2>
        <div className={styles.dati}>
          <Dato styles={styles} etichetta="Nome" valore={profilo.nome} />
          <Dato styles={styles} etichetta="Cognome" valore={profilo.cognome} />
          <Dato styles={styles} etichetta="E-mail verificata" valore={profilo.email} />
          <Dato styles={styles} etichetta="Organizzazione" valore={profilo.organizzazione?.denominazione} />
          {profilo.valutazioneMedia != null && (
            <Dato styles={styles} etichetta="Valutazione media"
              valore={profilo.valutazioneMedia.toLocaleString('it-IT', {
                minimumFractionDigits: 2, maximumFractionDigits: 2,
              })} />
          )}
        </div>
      </section>
      <section className={styles.sezione} aria-labelledby="titolo-account">
        <Title2 as="h2" id="titolo-account">Account</Title2>
        <EliminaAccountDialog />
      </section>
    </>
  );
}
