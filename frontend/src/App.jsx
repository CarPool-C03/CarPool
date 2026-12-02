// Rotte dell'interfaccia: una pagina per percorso (path navigazionale del RAD).
import { Route, Routes } from 'react-router';
import { UtenteProvider } from './auth/UtenteContext.jsx';
import Layout from './layout/Layout.jsx';
import RottaProtetta from './components/RottaProtetta.jsx';
import PaginaIniziale from './pages/PaginaIniziale.jsx';
import PaginaNonTrovata from './pages/PaginaNonTrovata.jsx';
import Login from './pages/Login.jsx';
import Home from './pages/Home.jsx';
import Profilo from './pages/Profilo.jsx';
import Ricerca from './pages/Ricerca.jsx';
import PubblicaViaggio from './pages/PubblicaViaggio.jsx';
import DettaglioViaggio from './pages/DettaglioViaggio.jsx';
import LeMiePrenotazioni from './pages/LeMiePrenotazioni.jsx';
import IMieiViaggi from './pages/miei-viaggi/IMieiViaggi.jsx';
import ModificaViaggio from './pages/ModificaViaggio.jsx';
import RichiesteRicevute from './pages/RichiesteRicevute.jsx';
import Report from './pages/report/Report.jsx';
import DaValutare from './pages/DaValutare.jsx';
import ValutaPartecipante from './pages/ValutaPartecipante.jsx';
import Registrazione from './pages/Registrazione.jsx';
import RegistrazioneInviata from './pages/RegistrazioneInviata.jsx';
import Verifica from './pages/Verifica.jsx';
import DashboardAmministratore from './pages/admin/DashboardAmministratore.jsx';
import Organizzazioni from './pages/admin/Organizzazioni.jsx';
import NuovaOrganizzazione from './pages/admin/NuovaOrganizzazione.jsx';
import DettaglioOrganizzazione from './pages/admin/DettaglioOrganizzazione.jsx';
import MembriRuoli from './pages/admin/MembriRuoli.jsx';

function protetta(ruoli, elemento) {
  return <RottaProtetta ruoli={ruoli}>{elemento}</RottaProtetta>;
}

export default function App() {
  return (
    <UtenteProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<PaginaIniziale />} />
          <Route path="/login" element={<Login />} />
          <Route path="/registrazione" element={<Registrazione />} />
          <Route path="/registrazione/inviata" element={<RegistrazioneInviata />} />
          <Route path="/verifica" element={<Verifica />} />
          <Route path="/home" element={protetta(['Membro'], <Home />)} />
          <Route
            path="/ricerca"
            element={protetta(['Membro'], <Ricerca />)}
          />
          <Route
            path="/viaggi/nuovo"
            element={protetta(['Membro'], <PubblicaViaggio />)}
          />
          <Route
            path="/viaggi/:id"
            element={protetta(['Membro'], <DettaglioViaggio />)}
          />
          <Route
            path="/miei-viaggi"
            element={protetta(['Membro'], <IMieiViaggi />)}
          />
          <Route
            path="/miei-viaggi/:id/modifica"
            element={protetta(['Membro'], <ModificaViaggio />)}
          />
          <Route
            path="/miei-viaggi/:id/richieste"
            element={protetta(['Membro'], <RichiesteRicevute />)}
          />
          <Route
            path="/prenotazioni"
            element={protetta(['Membro'], <LeMiePrenotazioni />)}
          />
          <Route
            path="/valutazioni"
            element={protetta(['Membro'], <DaValutare />)}
          />
          <Route
            path="/valutazioni/:viaggioId"
            element={protetta(['Membro'], <ValutaPartecipante />)}
          />
          <Route
            path="/profilo"
            element={protetta(['Membro'], <Profilo />)}
          />
          <Route
            path="/profilo/veicolo"
            element={protetta(['Membro'], <Profilo />)}
          />
          <Route
            path="/report"
            element={protetta(['MobilityManager'], <Report />)}
          />
          <Route
            path="/admin"
            element={protetta(['Amministratore'], <DashboardAmministratore />)}
          />
          <Route
            path="/admin/organizzazioni"
            element={protetta(['Amministratore'], <Organizzazioni />)}
          />
          <Route
            path="/admin/organizzazioni/nuova"
            element={protetta(['Amministratore'], <NuovaOrganizzazione />)}
          />
          <Route
            path="/admin/organizzazioni/:id"
            element={protetta(['Amministratore'], <DettaglioOrganizzazione />)}
          />
          <Route
            path="/admin/membri"
            element={protetta(['Amministratore'], <MembriRuoli />)}
          />
          <Route path="*" element={<PaginaNonTrovata />} />
        </Routes>
      </Layout>
    </UtenteProvider>
  );
}
