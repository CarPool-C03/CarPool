import {
  Button,
  Card,
  Field,
  Input,
  Select,
  Spinner,
  Text,
  Title2,
  makeStyles,
  tokens,
} from '@fluentui/react-components';

const useStyles = makeStyles({
  scheda: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spazio-3)',
    padding: 'var(--spazio-4)',
  },
  modulo: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 14rem), 1fr))',
    gap: 'var(--spazio-3)',
  },
  azioni: { gridColumn: '1 / -1' },
  nota: { color: tokens.colorNeutralForeground2 },
});

export default function ModuloReport({
  dati,
  erroriCampo,
  sedi,
  caricamentoSedi,
  invio,
  oggi,
  onCambia,
  onSubmit,
}) {
  const styles = useStyles();
  return (
    <Card className={styles.scheda}>
      <Title2 as="h2">Genera statistiche aggregate</Title2>
      <form className={styles.modulo} onSubmit={onSubmit} noValidate>
        <Field
          label="Sede dell'organizzazione"
          validationMessage={erroriCampo.sedeId}
          validationState={erroriCampo.sedeId ? 'error' : 'none'}
        >
          <Select
            name="sedeId"
            required
            value={dati.sedeId}
            disabled={caricamentoSedi || invio}
            onChange={(evento) => onCambia('sedeId', evento.target.value)}
          >
            <option value="">Seleziona una sede</option>
            {sedi.map((sede) => (
              <option key={sede.id} value={sede.id}>{sede.nome}</option>
            ))}
          </Select>
        </Field>
        <Field
          label="Data di inizio"
          validationMessage={erroriCampo.dal}
          validationState={erroriCampo.dal ? 'error' : 'none'}
        >
          <Input
            name="dal"
            type="date"
            required
            max={oggi}
            value={dati.dal}
            disabled={invio}
            onChange={(evento) => onCambia('dal', evento.target.value)}
          />
        </Field>
        <Field
          label="Data di fine"
          validationMessage={erroriCampo.al}
          validationState={erroriCampo.al ? 'error' : 'none'}
        >
          <Input
            name="al"
            type="date"
            required
            max={oggi}
            value={dati.al}
            disabled={invio}
            onChange={(evento) => onCambia('al', evento.target.value)}
          />
        </Field>
        <div className={styles.azioni}>
          <Button
            appearance="primary"
            type="submit"
            disabled={invio || caricamentoSedi}
          >
            {invio && <Spinner size="tiny" aria-hidden="true" />}
            {invio ? 'Generazione…' : 'Genera report'}
          </Button>
        </div>
      </form>
      <Text className={styles.nota}>
        Il periodo deve essere valido e non futuro. I dati sono aggregati: nessun
        nome o indirizzo e-mail personale viene mostrato.
      </Text>
    </Card>
  );
}
