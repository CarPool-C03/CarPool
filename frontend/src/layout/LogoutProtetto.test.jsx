import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { UtenteProvider } from '../auth/UtenteContext.jsx';
import RottaProtetta from '../components/RottaProtetta.jsx';
import Layout from './Layout.jsx';

const MEMBRO = { ruolo: 'Membro', membro: { nome: 'Luca' } };
function Indietro() {
  const navigate = useNavigate();
  return <button onClick={() => navigate(-1)}>Indietro di prova</button>;
}
afterEach(() => vi.unstubAllGlobals());
beforeEach(() => vi.stubGlobal('ResizeObserver', class {
  observe() {}
  unobserve() {}
  disconnect() {}
}));

function mostra() {
  render(
    <FluentProvider theme={webLightTheme}>
      <MemoryRouter initialEntries={['/profilo', '/home']}>
        <UtenteProvider utenteIniziale={MEMBRO}>
          <Layout>
            <Indietro />
            <Routes>
              <Route path="/" element={<p>Pagina iniziale pubblica</p>} />
              <Route path="/login" element={<p>Pagina login</p>} />
              <Route path="/home" element={<RottaProtetta><p>Home riservata</p></RottaProtetta>} />
              <Route path="/profilo" element={<RottaProtetta><p>Profilo riservato</p></RottaProtetta>} />
            </Routes>
          </Layout>
        </UtenteProvider>
      </MemoryRouter>
    </FluentProvider>,
  );
}

test('TC_SYS.20 - logout da rotta protetta: pagina iniziale e indietro senza contenuti riservati', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })));
  mostra();
  expect(screen.getByText('Home riservata')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Esci' }));
  expect(await screen.findByText('Pagina iniziale pubblica')).toBeInTheDocument();
  await waitFor(() => expect(screen.queryByText('Pagina login')).not.toBeInTheDocument());
  fireEvent.click(screen.getByRole('button', { name: 'Indietro di prova' }));
  expect(await screen.findByText('Pagina login')).toBeInTheDocument();
  expect(screen.queryByText('Home riservata')).not.toBeInTheDocument();
  expect(screen.queryByText('Profilo riservato')).not.toBeInTheDocument();
});

test('Logout: se il server fallisce resta autenticato e mostra l’errore', async () => {
  vi.stubGlobal('fetch', vi.fn().mockImplementation(() => Promise.resolve(new Response(JSON.stringify({
    errore: { codice: 'ERRORE_INTERNO', messaggio: 'Disconnessione non riuscita' },
  }), { status: 500 }))));
  mostra();
  fireEvent.click(screen.getByRole('button', { name: 'Esci' }));
  expect(await screen.findByText('Disconnessione non riuscita')).toBeInTheDocument();
  expect(screen.getByText('Home riservata')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Esci' })).toBeInTheDocument();
  expect(screen.queryByText('Pagina iniziale pubblica')).not.toBeInTheDocument();
});
