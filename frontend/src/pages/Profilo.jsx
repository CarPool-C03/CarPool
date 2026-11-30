import {
  Card,
  MessageBar,
  MessageBarBody,
  Spinner,
  Title1,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { richiesta } from '../api/client.js';
import DatiPersonali from './DatiPersonali.jsx';
import IlMioVeicolo from './IlMioVeicolo.jsx';

const useStyles = makeStyles({
  pagina: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-4)' },
  contenuto: {
    display: 'grid',
    gridTemplateColumns: 'minmax(190px, 250px) minmax(0, 1fr)',
    gap: 'var(--spazio-4)',
    '@media (max-width: 700px)': { gridTemplateColumns: '1fr' },
  },
  navigazione: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 'var(--spazio-3)', padding: '20px' },
  voce: {
    display: 'inline-flex',
    alignItems: 'center',
    boxSizing: 'border-box',
    inlineSize: 'fit-content',
    maxInlineSize: '100%',
    minBlockSize: '32px',
    padding: '5px 12px',
    border: `1px solid ${tokens.colorNeutralStroke1}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground1,
    color: tokens.colorNeutralForeground1,
    fontFamily: tokens.fontFamilyBase,
    fontSize: tokens.fontSizeBase300,
    fontWeight: tokens.fontWeightSemibold,
    textDecorationLine: 'none',
    overflowWrap: 'anywhere',
    ':hover': { backgroundColor: tokens.colorNeutralBackground1Hover },
  },
  voceAttiva: {
    backgroundColor: tokens.colorBrandBackground2,
    border: `1px solid ${tokens.colorBrandStroke1}`,
    fontWeight: tokens.fontWeightBold,
  },
  scheda: { display: 'flex', flexDirection: 'column', gap: '20px', padding: 'clamp(1rem, 3vw, 1.5rem)' },
});

export default function Profilo() {
  const styles = useStyles();
  const percorso = useLocation().pathname;
  const paginaVeicolo = percorso === '/profilo/veicolo';
  const [profilo, setProfilo] = useState(null);
  const [caricamento, setCaricamento] = useState(true);
  const [erroreCaricamento, setErroreCaricamento] = useState('');

  useEffect(() => {
    let attivo = true;
    richiesta('/api/profilo')
      .then((dati) => {
        if (attivo) setProfilo(dati);
      })
      .catch((errore) => {
        if (attivo) setErroreCaricamento(errore.message);
      })
      .finally(() => {
        if (attivo) setCaricamento(false);
      });
    return () => {
      attivo = false;
    };
  }, []);

  function aggiornaVeicolo(veicolo) {
    setProfilo((corrente) => ({ ...corrente, veicolo }));
  }

  if (caricamento) return <Spinner label="Caricamento profilo" />;
  if (erroreCaricamento) {
    return (
      <MessageBar intent="error">
        <MessageBarBody>{erroreCaricamento}</MessageBarBody>
      </MessageBar>
    );
  }
  if (!profilo) {
    return (
      <MessageBar intent="error">
        <MessageBarBody>Impossibile caricare il profilo.</MessageBarBody>
      </MessageBar>
    );
  }

  return (
    <section className={styles.pagina}>
      <Title1 as="h1">{paginaVeicolo ? 'Il mio veicolo' : 'Profilo e veicolo'}</Title1>
      <div className={styles.contenuto}>
        <Card className={styles.navigazione} aria-label="Sezioni del profilo">
          <Link
            to="/profilo"
            className={percorso === '/profilo' ? styles.voceAttiva : styles.voce}
            aria-current={percorso === '/profilo' ? 'page' : undefined}
          >
            Dati personali
          </Link>
          <Link
            to="/profilo/veicolo"
            className={paginaVeicolo ? styles.voceAttiva : styles.voce}
            aria-current={paginaVeicolo ? 'page' : undefined}
          >
            Il mio veicolo
          </Link>
          <Link to="/prenotazioni" className={styles.voce}>
            Le mie prenotazioni
          </Link>
        </Card>
        <Card className={styles.scheda}>
          {paginaVeicolo ? (
            <IlMioVeicolo profilo={profilo} onVeicoloRegistrato={aggiornaVeicolo} />
          ) : (
            <DatiPersonali profilo={profilo} />
          )}
        </Card>
      </div>
    </section>
  );
}
