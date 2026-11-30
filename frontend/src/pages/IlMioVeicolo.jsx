import {
  MessageBar,
  MessageBarBody,
  Text,
  makeStyles,
} from '@fluentui/react-components';
import { useState } from 'react';
import { ErroreApi, ErroreValidazione, richiesta } from '../api/client.js';
import CampoModulo from '../components/CampoModulo.jsx';
import RigaAzioni from '../components/RigaAzioni.jsx';

const useStyles = makeStyles({
  contenuto: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-3)' },
  dati: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 11rem), 1fr))',
    gap: 'var(--spazio-3)',
  },
  dato: { display: 'flex', flexDirection: 'column', gap: '4px' },
  modulo: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-3)', maxWidth: '520px' },
});

function Dato({ styles, etichetta, valore }) {
  return (
    <div className={styles.dato}>
      <Text weight="semibold">{etichetta}</Text>
      <Text>{valore || '—'}</Text>
    </div>
  );
}

function messaggiPerCampo(errori) {
  return errori.reduce((risultato, errore) => {
    risultato[errore.campo] = errore.messaggio;
    return risultato;
  }, {});
}

export default function IlMioVeicolo({ profilo, onVeicoloRegistrato }) {
  const styles = useStyles();
  const [modello, setModello] = useState('');
  const [colore, setColore] = useState('');
  const [posti, setPosti] = useState('');
  const [erroriCampo, setErroriCampo] = useState({});
  const [erroreInvio, setErroreInvio] = useState('');
  const [salvataggio, setSalvataggio] = useState(false);

  async function salvaVeicolo(evento) {
    evento.preventDefault();
    setErroriCampo({});
    setErroreInvio('');
    setSalvataggio(true);
    try {
      const veicolo = await richiesta('/api/profilo/veicolo', {
        metodo: 'POST',
        corpo: {
          modello,
          colore,
          numeroPostiPasseggeri: posti === '' ? null : Number(posti),
        },
      });
      onVeicoloRegistrato(veicolo);
    } catch (errore) {
      if (errore instanceof ErroreValidazione) {
        setErroriCampo(messaggiPerCampo(errore.errori));
      } else if (errore instanceof ErroreApi && errore.stato === 409) {
        setErroreInvio(errore.message);
      } else {
        setErroreInvio(errore.message);
      }
    } finally {
      setSalvataggio(false);
    }
  }

  return (
    <section className={styles.contenuto}>
      <Text>Il numero di posti passeggeri non include il conducente.</Text>
      {profilo.veicolo ? (
        <div className={styles.dati}>
          <Dato styles={styles} etichetta="Modello" valore={profilo.veicolo.modello} />
          <Dato styles={styles} etichetta="Colore" valore={profilo.veicolo.colore} />
          <Dato
            styles={styles}
            etichetta="Posti passeggeri"
            valore={profilo.veicolo.numeroPostiPasseggeri}
          />
        </div>
      ) : (
        <form className={styles.modulo} onSubmit={salvaVeicolo} noValidate>
          <CampoModulo
            etichetta="Modello"
            nome="modello"
            errore={erroriCampo.modello}
            maxLength={100}
            value={modello}
            onChange={(evento) => setModello(evento.target.value)}
          />
          <CampoModulo
            etichetta="Colore"
            nome="colore"
            errore={erroriCampo.colore}
            maxLength={50}
            value={colore}
            onChange={(evento) => setColore(evento.target.value)}
          />
          <CampoModulo
            etichetta="Posti passeggeri"
            nome="numeroPostiPasseggeri"
            errore={erroriCampo.numeroPostiPasseggeri}
            type="number"
            min={1}
            step={1}
            value={posti}
            onChange={(evento) => setPosti(evento.target.value)}
          />
          {erroreInvio && (
            <MessageBar intent="error" role="alert">
              <MessageBarBody>{erroreInvio}</MessageBarBody>
            </MessageBar>
          )}
          <RigaAzioni
            azioni={[{ etichetta: 'Salva veicolo', type: 'submit', disabled: salvataggio }]}
            indicePrimaria={0}
          />
        </form>
      )}
    </section>
  );
}
