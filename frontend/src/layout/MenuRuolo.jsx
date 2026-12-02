// Voci del menu in base al ruolo dell'utente.
import {
  Button,
  CounterBadge,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { matchPath, NavLink, useLocation, useNavigate } from 'react-router';
import { useEffect, useState } from 'react';
import { richiesta } from '../api/client.js';
import { schermoCompatto } from '../styles/tema.js';
import { useUtente } from '../auth/UtenteContext.jsx';
import { vociPerUtente } from './vociMenu.js';

const useStyles = makeStyles({
  desktop: {
    display: 'flex',
    alignItems: 'center',
    gap: 'var(--spazio-2)',
    flexWrap: 'wrap',
    [schermoCompatto]: { display: 'none' },
  },
  mobile: {
    display: 'none',
    [schermoCompatto]: {
      display: 'inline-flex',
      flexShrink: 0,
    },
  },
  pulsanteMobile: { minWidth: '44px', minHeight: '44px' },
  contatore: { marginInlineStart: 'var(--spazio-1)' },
  voceMobile: {
    '&[aria-current="page"]': {
      backgroundColor: tokens.colorBrandBackground2,
      color: tokens.colorBrandForeground1,
    },
  },
  voce: {
    display: 'inline-flex',
    alignItems: 'center',
    minHeight: '44px',
    paddingInline: 'var(--spazio-2)',
    borderRadius: tokens.borderRadiusMedium,
    textDecoration: 'none',
    color: tokens.colorNeutralForeground1,
    fontWeight: tokens.fontWeightSemibold,
    ':hover': { backgroundColor: tokens.colorBrandBackground2 },
    '&[aria-current="page"]': {
      backgroundColor: tokens.colorBrandBackground2,
      color: tokens.colorBrandForeground1,
      textDecoration: 'underline',
      textUnderlineOffset: '4px',
    },
  },
  visitatoreAccedi: { border: `1px solid ${tokens.colorNeutralStroke2}` },
  visitatoreRegistrati: {
    backgroundColor: tokens.colorBrandBackground,
    color: tokens.colorNeutralForegroundOnBrand,
    ':hover': { backgroundColor: tokens.colorBrandBackgroundHover },
  },
});

function IconaMenu() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
      <path
        d="M3 5h14M3 10h14M3 15h14"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Voce({ etichetta, percorso, visitatore = false, conteggio = 0 }) {
  const styles = useStyles();
  const classeVisitatore = visitatore
    ? etichetta === 'Registrati'
      ? styles.visitatoreRegistrati
      : styles.visitatoreAccedi
    : '';
  return (
    <NavLink to={percorso} end={percorso === '/admin'} className={`${styles.voce} ${classeVisitatore}`}>
      {etichetta}
      {conteggio > 0 && <CounterBadge count={conteggio} size="small" className={styles.contatore} />}
    </NavLink>
  );
}

export default function MenuRuolo({ onErroreLogout }) {
  const { utente, esci } = useUtente();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const styles = useStyles();
  const [valutazioniDaFare, setValutazioniDaFare] = useState(0);

  useEffect(() => {
    if (!utente || utente.ruolo === 'Amministratore') return undefined;
    let attivo = true;
    richiesta('/api/valutazioni/da-fare')
      .then((risposta) => {
        if (!Array.isArray(risposta?.daFare)) return;
        const totale = risposta.daFare.reduce((somma, elemento) => (
          somma + (Array.isArray(elemento.persone) ? elemento.persone.length : 1)
        ), 0);
        if (attivo) setValutazioniDaFare(totale);
      })
      .catch(() => {});
    return () => {
      attivo = false;
    };
  }, [utente]);

  async function gestisciLogout() {
    onErroreLogout?.('');
    try {
      await esci();
      navigate('/', { replace: true });
    } catch (errore) {
      onErroreLogout?.(errore.message);
    }
  }

  const voci = vociPerUtente(utente);
  const conteggioValutazioni = utente && utente.ruolo !== 'Amministratore'
    ? valutazioniDaFare
    : 0;

  return (
    <>
      <nav className={styles.desktop} aria-label="Menu principale">
        {voci.map((voce) => (
          <Voce
            key={voce.percorso}
            {...voce}
            visitatore={!utente}
            conteggio={voce.contaValutazioni ? conteggioValutazioni : 0}
          />
        ))}
        {utente && (
          <Button appearance="subtle" onClick={gestisciLogout}>
            Esci
          </Button>
        )}
      </nav>
      <div className={styles.mobile}>
        <Menu>
          <MenuTrigger disableButtonEnhancement>
            <Button className={styles.pulsanteMobile} aria-label="Apri menu">
              <IconaMenu />
            </Button>
          </MenuTrigger>
          <MenuPopover>
            <MenuList>
              {voci.map((voce) => (
                <MenuItem
                  key={voce.percorso}
                  className={styles.voceMobile}
                  aria-current={matchPath({
                    path: voce.percorso,
                    end: voce.percorso === '/admin',
                  }, pathname) ? 'page' : undefined}
                  onClick={() => navigate(voce.percorso)}
                >
                  {voce.etichetta}
                  {voce.contaValutazioni && conteggioValutazioni > 0 && (
                    <CounterBadge count={conteggioValutazioni} size="small" className={styles.contatore} />
                  )}
                </MenuItem>
              ))}
              {utente && <MenuItem onClick={gestisciLogout}>Esci</MenuItem>}
            </MenuList>
          </MenuPopover>
        </Menu>
      </div>
    </>
  );
}
