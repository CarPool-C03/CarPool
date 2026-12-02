import {
  Badge,
  Button,
  Card,
  Text,
  Title2,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { richiesta } from '../api/client.js';
import { dataOraMostrata } from './ricercaUtilita.js';
import { prossimoViaggio } from './home/prossimoViaggio.js';

const useStyles = makeStyles({
  riquadri: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 19rem), 1fr))', gap: 'var(--spazio-3)' },
  stato: { color: tokens.colorNeutralForeground2 },
  avviso: { color: tokens.colorPaletteDarkOrangeForeground1 },
  riquadro: { display: 'flex', flexDirection: 'column', gap: 'var(--spazio-2)', padding: 'var(--spazio-4)' },
  azioni: { display: 'flex', flexWrap: 'wrap', gap: 'var(--spazio-2)' },
});

function prossimaRichiesta(richieste, stato) {
  const adesso = Date.now();
  return richieste
    .filter((richiestaUtente) => (
      richiestaUtente.stato === stato &&
      new Date(richiestaUtente.viaggio.dataOraPartenza).getTime() > adesso
    ))
    .sort((a, b) => (
      new Date(a.viaggio.dataOraPartenza) - new Date(b.viaggio.dataOraPartenza)
    ))[0];
}

export default function RiquadriPrenotazioniHome() {
  const styles = useStyles();
  const navigate = useNavigate();
  const [viaggi, setViaggi] = useState(null);
  const [richieste, setRichieste] = useState(null);
  const [erroreViaggi, setErroreViaggi] = useState('');
  const [erroreRichieste, setErroreRichieste] = useState('');

  useEffect(() => {
    let attivo = true;
    richiesta('/api/viaggi/miei')
      .then((risposta) => {
        if (!risposta?.attivi || !risposta?.conclusi) {
          throw new Error('Risposta non valida durante il caricamento dei viaggi');
        }
        if (attivo) setViaggi(risposta);
      })
      .catch((errore) => {
        if (attivo) setErroreViaggi(errore.message);
      });
    richiesta('/api/richieste/mie')
      .then((risposta) => {
        if (!Array.isArray(risposta?.richieste)) {
          throw new Error('Risposta non valida durante il caricamento delle richieste');
        }
        if (attivo) setRichieste(risposta.richieste);
      })
      .catch((errore) => {
        if (attivo) setErroreRichieste(errore.message);
      });
    return () => {
      attivo = false;
    };
  }, []);

  const prossimo = prossimoViaggio({
    viaggiConducente: viaggi ?? { attivi: [], conclusi: [] },
    richieste: richieste ?? [],
  });
  const prossimaInAttesa = richieste && prossimaRichiesta(richieste, 'InAttesa');
  const caricamentoViaggi = viaggi === null && !erroreViaggi;
  const caricamentoRichieste = richieste === null && !erroreRichieste;
  const datiDisponibili = viaggi !== null && richieste !== null;

  let contenutoProssimo;
  if (prossimo) {
    contenutoProssimo = prossimo.ruolo === 'Conducente' ? (
      <>
        <Badge appearance="filled" color="brand">Conducente</Badge>
        <Text>{dataOraMostrata(prossimo.viaggio.dataOraPartenza)}</Text>
        <Text>
          {prossimo.viaggio.puntoPartenza} → {prossimo.viaggio.sede?.nome}
        </Text>
        <Text>Posti disponibili: {prossimo.viaggio.postiDisponibili}</Text>
        <Text>
          Richieste in attesa: {(prossimo.viaggio.richieste ?? []).filter(
            (richiestaViaggio) => richiestaViaggio.stato === 'InAttesa',
          ).length}
        </Text>
        <div className={styles.azioni}>
          <Button appearance="primary" onClick={() => navigate(`/miei-viaggi/${prossimo.viaggio.id}/richieste`)}>
            Gestisci richieste
          </Button>
          <Button onClick={() => navigate(`/viaggi/${prossimo.viaggio.id}`)}>
            Dettaglio viaggio
          </Button>
        </div>
      </>
    ) : (
      <>
        <Badge appearance="filled" color="success">Accettata</Badge>
        <Text>{dataOraMostrata(prossimo.viaggio.dataOraPartenza)}</Text>
        <Text>
          {prossimo.viaggio.puntoPartenza} → {prossimo.viaggio.sede?.nome}
        </Text>
        <Text>
          Con {prossimo.viaggio.conducente.nome} {prossimo.viaggio.conducente.cognome} · Passeggero
        </Text>
        <Button onClick={() => navigate(`/viaggi/${prossimo.viaggio.id}`)}>
          Dettaglio viaggio
        </Button>
      </>
    );
  } else if (caricamentoViaggi || caricamentoRichieste) {
    contenutoProssimo = <Text className={styles.stato}>Caricamento…</Text>;
  } else if (!datiDisponibili) {
    contenutoProssimo = <Text className={styles.stato}>Dati non disponibili</Text>;
  } else {
    contenutoProssimo = (
      <>
        <Text className={styles.stato}>Nessun viaggio in programma</Text>
        <div className={styles.azioni}>
          <Button appearance="primary" onClick={() => navigate('/ricerca')}>Cerca un viaggio</Button>
          <Button onClick={() => navigate('/viaggi/nuovo')}>Pubblica un viaggio</Button>
        </div>
      </>
    );
  }

  return (
    <>
      {(erroreViaggi || erroreRichieste) && (
        <Text className={styles.avviso}>Alcuni dati non sono disponibili.</Text>
      )}
      <section className={styles.riquadri} aria-label="Riepilogo prenotazioni" aria-live="polite">
        <Card className={styles.riquadro}>
          <Title2 as="h2">Il tuo prossimo viaggio</Title2>
          {contenutoProssimo}
        </Card>
        <Card className={styles.riquadro}>
          <Title2 as="h2">Le tue richieste</Title2>
          {caricamentoRichieste ? (
            <Text className={styles.stato}>Caricamento…</Text>
          ) : erroreRichieste ? (
            <Text className={styles.stato}>Richieste non disponibili</Text>
          ) : prossimaInAttesa ? (
            <>
              <Badge appearance="filled" color="warning">In attesa</Badge>
              <Text>{dataOraMostrata(prossimaInAttesa.viaggio.dataOraPartenza)}</Text>
              <Text>
                {prossimaInAttesa.viaggio.puntoPartenza} → {prossimaInAttesa.viaggio.sede?.nome}
              </Text>
              <Button onClick={() => navigate('/prenotazioni')}>Le mie prenotazioni</Button>
            </>
          ) : <Text className={styles.stato}>Non hai richieste in attesa</Text>}
        </Card>
      </section>
    </>
  );
}
