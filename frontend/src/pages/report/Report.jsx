import { Spinner, makeStyles } from '@fluentui/react-components';
import { useEffect, useRef, useState } from 'react';
import { ErroreValidazione, richiesta } from '../../api/client.js';
import AvvisoErrore from '../../components/AvvisoErrore.jsx';
import IntestazionePagina from '../../components/IntestazionePagina.jsx';
import ModuloReport from './ModuloReport.jsx';
import ReportRisultati from './ReportRisultati.jsx';
import { periodoPredefinito } from './periodoReport.js';

const useStyles = makeStyles({
  pagina: {
    display: 'flex',
    flexDirection: 'column',
    gap: 'var(--spazio-4)',
  },
});

function erroriPerCampo(errori) {
  return Object.fromEntries(errori.map(({ campo, messaggio }) => [campo, messaggio]));
}

function rispostaValida(risposta) {
  return risposta
    && risposta.sede
    && Number.isInteger(risposta.totali?.viaggiCondivisi)
    && Number.isInteger(risposta.totali?.postiOfferti)
    && Number.isInteger(risposta.totali?.passeggeriTrasportati)
    && Array.isArray(risposta.mesi)
    && risposta.mesi.every((mese) => (
      typeof mese.mese === 'string'
      && Number.isInteger(mese.viaggiCondivisi)
      && Number.isInteger(mese.postiOfferti)
      && Number.isInteger(mese.passeggeriTrasportati)
    ))
    && typeof risposta.avviso !== 'undefined';
}

export default function Report() {
  const styles = useStyles();
  const [sedi, setSedi] = useState([]);
  const [dati, setDati] = useState(() => periodoPredefinito());
  const [oggi] = useState(() => periodoPredefinito().al);
  const [erroriCampo, setErroriCampo] = useState({});
  const [errore, setErrore] = useState('');
  const [report, setReport] = useState(null);
  const [caricamentoSedi, setCaricamentoSedi] = useState(true);
  const [invio, setInvio] = useState(false);
  const titoloRisultati = useRef(null);

  useEffect(() => {
    let attivo = true;
    richiesta('/api/sedi')
      .then((risultato) => {
        if (!Array.isArray(risultato)) {
          throw new Error('Risposta non valida durante il caricamento delle sedi');
        }
        if (!attivo) return;
        setSedi(risultato);
        if (risultato.length === 1) {
          setDati((correnti) => ({ ...correnti, sedeId: String(risultato[0].id) }));
        }
      })
      .catch((erroreSedi) => {
        if (attivo) setErrore(erroreSedi.message);
      })
      .finally(() => {
        if (attivo) setCaricamentoSedi(false);
      });
    return () => { attivo = false; };
  }, []);

  useEffect(() => {
    if (report) titoloRisultati.current?.focus();
  }, [report]);

  function cambia(campo, valore) {
    setDati((correnti) => ({ ...correnti, [campo]: valore }));
  }

  async function generaReport(evento) {
    evento.preventDefault();
    setErroriCampo({});
    setErrore('');
    setReport(null);
    setInvio(true);
    try {
      const parametri = new URLSearchParams(dati);
      const risultato = await richiesta(`/api/report?${parametri}`);
      if (!rispostaValida(risultato)) {
        throw new Error('Risposta non valida durante la generazione del report');
      }
      setReport(risultato);
    } catch (erroreReport) {
      if (erroreReport instanceof ErroreValidazione) {
        setErroriCampo(erroriPerCampo(erroreReport.errori));
      } else {
        setErrore(erroreReport.message);
      }
    } finally {
      setInvio(false);
    }
  }

  const modificato = report && (
    dati.sedeId !== String(report.sede.id)
    || dati.dal !== report.dal
    || dati.al !== report.al
  );

  return (
    <section className={styles.pagina}>
      <IntestazionePagina titolo="Report PSCL" />
      <ModuloReport
        dati={dati}
        erroriCampo={erroriCampo}
        sedi={sedi}
        caricamentoSedi={caricamentoSedi}
        invio={invio}
        oggi={oggi}
        onCambia={cambia}
        onSubmit={generaReport}
      />
      {caricamentoSedi && <Spinner label="Caricamento sedi" />}
      {errore && <AvvisoErrore>{errore}</AvvisoErrore>}
      {report && (
        <ReportRisultati
          report={report}
          modificato={modificato}
          titoloRef={titoloRisultati}
        />
      )}
    </section>
  );
}
