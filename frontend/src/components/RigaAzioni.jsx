import { Button, makeStyles } from '@fluentui/react-components';

const useStyles = makeStyles({
  riga: { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--spazio-2)' },
  pulsante: { inlineSize: 'fit-content', maxInlineSize: '100%' },
});

export default function RigaAzioni({ azioni, indicePrimaria = -1 }) {
  const styles = useStyles();
  return (
    <div className={styles.riga}>
      {azioni.map((azione, indice) => (
        <Button
          key={indice}
          className={styles.pulsante}
          appearance={indice === indicePrimaria ? 'primary' : 'secondary'}
          data-appearance={indice === indicePrimaria ? 'primary' : 'secondary'}
          type={azione.type || 'button'}
          disabled={azione.disabled}
          onClick={azione.onClick}
        >
          {azione.etichetta}
        </Button>
      ))}
    </div>
  );
}
