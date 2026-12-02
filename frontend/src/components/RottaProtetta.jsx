// Guardia delle rotte: richiede un utente e, se indicati, i ruoli ammessi.
import { Navigate } from 'react-router';
import { Spinner, makeStyles } from '@fluentui/react-components';
import { useUtente } from '../auth/UtenteContext.jsx';

const useStyles = makeStyles({
  caricamento: {
    minHeight: '50vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

function ruoloAmmesso(ruolo, ruoli) {
  if (!ruoli || ruoli.length === 0) return true;
  if (ruoli.includes(ruolo)) return true;
  return ruolo === 'MobilityManager' && ruoli.includes('Membro');
}

export default function RottaProtetta({ ruoli, children }) {
  const styles = useStyles();
  const { utente, caricamento } = useUtente();

  if (caricamento) {
    return (
      <div className={styles.caricamento}>
        <Spinner label="Caricamento…" />
      </div>
    );
  }

  if (!utente) {
    return <Navigate to="/login" replace />;
  }

  if (!ruoloAmmesso(utente.ruolo, ruoli)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
