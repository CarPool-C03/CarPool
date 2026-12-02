import { MessageBar, MessageBarBody, Tab, TabList, makeStyles } from '@fluentui/react-components';
import { useLocation, useSearchParams } from 'react-router';
import IntestazionePagina from '../../components/IntestazionePagina.jsx';
import { useMieiViaggi } from './useMieiViaggi.js';
import ViaggiConducente from './ViaggiConducente.jsx';
import ViaggiPasseggero from './ViaggiPasseggero.jsx';

const useStyles = makeStyles({
  pagina: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-4)' },
});

export default function IMieiViaggi() {
  const styles = useStyles();
  const location = useLocation();
  const [parametri, setParametri] = useSearchParams();
  const vista = parametri.get('vista') === 'passeggero' ? 'passeggero' : 'conducente';
  const {
    viaggi,
    errore,
    richieste,
    erroreRichieste,
    ricaricaRichieste,
    aggiornaRichiesta,
    eliminazioneId,
    viaggioDaCancellare,
    cancella,
    confermaCancellazione,
    chiudiDialog,
  } = useMieiViaggi();

  function cambiaVista(_, dati) {
    const prossimi = new URLSearchParams(parametri);
    if (dati.value === 'passeggero') {
      prossimi.set('vista', 'passeggero');
    } else {
      prossimi.delete('vista');
    }
    setParametri(prossimi);
  }

  return (
    <section className={styles.pagina}>
      <IntestazionePagina titolo="I miei viaggi" />
      {location.state?.messaggio && (
        <MessageBar intent="success" role="status">
          <MessageBarBody>{location.state.messaggio}</MessageBarBody>
        </MessageBar>
      )}
      <TabList selectedValue={vista} onTabSelect={cambiaVista}>
        <Tab value="conducente">Come conducente</Tab>
        <Tab value="passeggero">Come passeggero</Tab>
      </TabList>
      {vista === 'conducente' ? (
        <ViaggiConducente
          viaggi={viaggi}
          errore={errore}
          eliminazioneId={eliminazioneId}
          viaggioDaCancellare={viaggioDaCancellare}
          cancella={cancella}
          confermaCancellazione={confermaCancellazione}
          chiudiDialog={chiudiDialog}
        />
      ) : (
        <ViaggiPasseggero
          richieste={richieste}
          errore={erroreRichieste}
          onRicarica={ricaricaRichieste}
          onAggiorna={aggiornaRichiesta}
        />
      )}
    </section>
  );
}
