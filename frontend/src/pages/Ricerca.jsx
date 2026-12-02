import { useEffect, useRef } from 'react';
import {
  Button,
  Card,
  Text,
  tokens,
  Title1,
  Title2,
  makeStyles,
} from '@fluentui/react-components';
import { useLocation } from 'react-router';
import AvvisoErrore from '../components/AvvisoErrore.jsx';
import FiltroRicerca from './FiltroRicerca.jsx';
import SchedaViaggio from './SchedaViaggio.jsx';
import ElencoViaggiDisponibili from './ricerca/ElencoViaggiDisponibili.jsx';
import { useRicercaViaggi } from './ricerca/useRicercaViaggi.js';
import { leggiFiltri } from './ricercaUtilita.js';

const useStyles = makeStyles({
  pagina: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-4)' },
  vuoto: { padding: 'var(--spazio-4)', color: tokens.colorNeutralForeground2 },
  risultati: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-3)' },
  intestazione: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 'var(--spazio-3)',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});

export default function Ricerca() {
  const { search } = useLocation();
  return <RicercaConFiltri key={JSON.stringify(leggiFiltri(search))} search={search} />;
}

function RicercaConFiltri({ search }) {
  const styles = useStyles();
  const risultatiRef = useRef(null);
  const {
    filtri,
    sedi,
    errori,
    errore,
    viaggi,
    caricamento,
    caricamentoSedi,
    disponibili,
    pagina,
    totale,
    dimensionePagina,
    erroreDisponibili,
    caricamentoDisponibili,
    aggiorna,
    invia,
    cambiaPagina,
    azzeraFiltri,
  } = useRicercaViaggi(search);

  useEffect(() => {
    if (viaggi !== null) {
      risultatiRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }
  }, [viaggi, search]);

  return (
    <section className={styles.pagina}>
      <Title1 as="h1">Cerca viaggi</Title1>
      <FiltroRicerca
        filtri={filtri}
        sedi={sedi}
        errori={errori}
        caricamento={caricamento}
        caricamentoSedi={caricamentoSedi}
        onCambia={aggiorna}
        onInvia={invia}
      />

      <ElencoViaggiDisponibili
        viaggi={disponibili}
        pagina={pagina}
        totale={totale}
        dimensionePagina={dimensionePagina}
        caricamento={caricamentoDisponibili}
        errore={erroreDisponibili}
        onPagina={cambiaPagina}
      />

      {errore && <AvvisoErrore>{errore}</AvvisoErrore>}
      <div ref={risultatiRef} aria-live="polite">
        {caricamento && <Text>Ricerca in corso…</Text>}
        {viaggi !== null && (
          <section className={styles.risultati} aria-labelledby="titolo-risultati">
            <div className={styles.intestazione}>
              <Title2 as="h2" id="titolo-risultati">Risultati della ricerca</Title2>
              <Button appearance="subtle" onClick={azzeraFiltri}>Azzera filtri</Button>
            </div>
            {viaggi.length === 0 ? (
              <Card className={styles.vuoto}>
                Nessun viaggio disponibile per i filtri inseriti
              </Card>
            ) : viaggi.map((viaggio) => (
              <SchedaViaggio key={viaggio.id} viaggio={viaggio} />
            ))}
          </section>
        )}
      </div>
    </section>
  );
}
