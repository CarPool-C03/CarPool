import {
  Badge,
  Button,
  Card,
  MessageBar,
  MessageBarBody,
  Select,
  Spinner,
  Text,
  Title1,
  makeStyles,
  tokens,
  Field,
} from '@fluentui/react-components';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ErroreApi, ErroreValidazione, richiesta } from '../api/client.js';
import CampoModulo from '../components/CampoModulo.jsx';

const useStyles = makeStyles({
  pagina: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-4)' },
  scheda: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-3)', padding: 'clamp(1rem, 3vw, 1.5rem)', maxWidth: '720px' },
  modulo: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 'var(--spazio-3, 1rem)' },
  ora: { gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 'var(--spazio-3, 1rem)' },
  erroreOra: { gridColumn: '1 / -1' },
  posti: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-1, 0.5rem)' },
  veicolo: {
    height: 'auto', minHeight: '20px', maxWidth: '100%',
    whiteSpace: 'normal', overflowWrap: 'anywhere', paddingBlock: '4px',
    borderRadius: tokens.borderRadiusMedium,
  },
  azioni: { gridColumn: '1 / -1', display: 'flex', flexWrap: 'wrap', gap: 'var(--spazio-2, 0.75rem)', alignItems: 'center' },
});

function messaggi(errori) {
  return Object.fromEntries(errori.map(({ campo, messaggio }) => [campo, messaggio]));
}

export default function PubblicaViaggio() {
  const styles = useStyles();
  const navigate = useNavigate();
  const [caricamento, setCaricamento] = useState(true);
  const [pubblicazione, setPubblicazione] = useState(null);
  const [profilo, setProfilo] = useState(null);
  const [erroreVeicolo, setErroreVeicolo] = useState('');
  const [errore, setErrore] = useState('');
  const [dati, setDati] = useState({
    puntoPartenza: '', sedeId: '', data: '', ora: '', postiOfferti: '', contributoIndicativoEuro: '',
  });
  const [erroriCampo, setErroriCampo] = useState({});
  const [invio, setInvio] = useState(false);

  useEffect(() => {
    let attivo = true;
    richiesta('/api/viaggi/pubblicazione')
      .then(async (datiPubblicazione) => {
        const datiProfilo = await richiesta('/api/profilo');
        if (attivo) {
          setPubblicazione(datiPubblicazione);
          setProfilo(datiProfilo);
        }
      })
      .catch((erroreCaricamento) => {
        if (!attivo) return;
        if (erroreCaricamento instanceof ErroreApi && erroreCaricamento.stato === 409) {
          setErroreVeicolo(erroreCaricamento.message);
        } else setErrore(erroreCaricamento.message);
      })
      .finally(() => {
        if (attivo) setCaricamento(false);
      });
    return () => { attivo = false; };
  }, []);

  function cambia(campo, valore) {
    setDati((correnti) => ({ ...correnti, [campo]: valore }));
  }

  async function invia(evento) {
    evento.preventDefault();
    setErroriCampo({});
    setErrore('');
    setInvio(true);
    try {
      await richiesta('/api/viaggi', {
        metodo: 'POST',
        corpo: {
          dataOraPartenza: dati.data && dati.ora ? `${dati.data}T${dati.ora}:00` : null,
          puntoPartenza: dati.puntoPartenza,
          sedeId: dati.sedeId === '' ? null : Number(dati.sedeId),
          postiOfferti: dati.postiOfferti === '' ? null : Number(dati.postiOfferti),
          contributoIndicativoEuro: dati.contributoIndicativoEuro === '' ? null : Number(dati.contributoIndicativoEuro),
        },
      });
      navigate('/miei-viaggi', { state: { messaggio: 'Viaggio pubblicato' } });
    } catch (erroreInvio) {
      if (erroreInvio instanceof ErroreValidazione) setErroriCampo(messaggi(erroreInvio.errori));
      else if (erroreInvio instanceof ErroreApi) setErrore(erroreInvio.message);
      else setErrore(erroreInvio.message);
    } finally {
      setInvio(false);
    }
  }

  if (caricamento) return <Spinner label="Caricamento pubblicazione" />;
  if (erroreVeicolo) {
    return (
      <Card className={styles.scheda}>
        <Title1 as="h1">Pubblica un viaggio</Title1>
        <MessageBar intent="warning"><MessageBarBody>{erroreVeicolo}</MessageBarBody></MessageBar>
        <Link to="/profilo/veicolo">Inserisci i dati del veicolo</Link>
      </Card>
    );
  }
  if (errore) return <MessageBar intent="error"><MessageBarBody>{errore}</MessageBarBody></MessageBar>;

  return (
    <section className={styles.pagina}>
      <Title1 as="h1">Pubblica un viaggio</Title1>
      <Card className={styles.scheda}>
        <Text weight="semibold">Nuovo annuncio</Text>
        <Badge appearance="tint" className={styles.veicolo}>
          Veicolo: {profilo?.veicolo?.modello} · {pubblicazione?.postiMassimi} posti passeggeri
        </Badge>
        <form className={styles.modulo} onSubmit={invia} noValidate>
          <CampoModulo etichetta="Partenza da" nome="puntoPartenza" maxLength={200} required
            errore={erroriCampo.puntoPartenza} value={dati.puntoPartenza}
            onChange={(evento) => cambia('puntoPartenza', evento.target.value)} />
          <Field label="Sede di destinazione" validationMessage={erroriCampo.sedeId}
            validationState={erroriCampo.sedeId ? 'error' : 'none'}>
            <Select name="sedeId" required value={dati.sedeId}
              onChange={(evento) => cambia('sedeId', evento.target.value)}>
              <option value="">Seleziona una sede</option>
              {pubblicazione?.sedi.map((sede) => <option key={sede.id} value={sede.id}>{sede.nome}</option>)}
            </Select>
          </Field>
          <div className={styles.ora}>
            <CampoModulo etichetta="Data" nome="data" type="date" required
              errore={undefined} value={dati.data} onChange={(evento) => cambia('data', evento.target.value)} />
            <CampoModulo etichetta="Orario di partenza" nome="ora" type="time" required
              errore={undefined} value={dati.ora} onChange={(evento) => cambia('ora', evento.target.value)} />
            {erroriCampo.dataOraPartenza && (
              <Field
                className={styles.erroreOra}
                validationMessage={erroriCampo.dataOraPartenza}
                validationState="error"
              />
            )}
          </div>
          <div className={styles.posti}>
            <CampoModulo etichetta="Posti offerti" nome="postiOfferti" type="number" min={1} max={pubblicazione?.postiMassimi} step={1}
              errore={erroriCampo.postiOfferti} value={dati.postiOfferti}
              onChange={(evento) => cambia('postiOfferti', evento.target.value)} />
            <Text size={200}>
              I posti offerti non possono superare {pubblicazione?.postiMassimi} posti passeggeri del veicolo.
            </Text>
          </div>
          <CampoModulo etichetta="Contributo spese indicativo (€ / passeggero, Facoltativo)" nome="contributo"
            type="number" min={0} step={0.01} errore={erroriCampo.contributoIndicativoEuro}
            value={dati.contributoIndicativoEuro}
            onChange={(evento) => cambia('contributoIndicativoEuro', evento.target.value)} />
          <div className={styles.azioni}>
            <Button appearance="primary" type="submit" disabled={invio}>Pubblica un viaggio</Button>
            <Button appearance="secondary" type="button" onClick={() => navigate('/miei-viaggi')}>
              I miei viaggi
            </Button>
          </div>
        </form>
      </Card>
    </section>
  );
}
