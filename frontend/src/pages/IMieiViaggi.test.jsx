import { afterEach, describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';

vi.mock('../api/client.js', () => ({
  ErroreApi: class ErroreApi extends Error {},
  ErroreValidazione: class ErroreValidazione extends Error {
    constructor(errori) {
      super('Dati non validi');
      this.errori = errori;
    }
  },
  richiesta: vi.fn(),
}));

import { ErroreValidazione, richiesta } from '../api/client.js';
import IMieiViaggi from './miei-viaggi/IMieiViaggi.jsx';
import ModificaViaggio from './ModificaViaggio.jsx';
import RichiesteRicevute from './RichiesteRicevute.jsx';

const viaggio = {
  id: 7,
  stato: 'Attivo',
  dataOraPartenza: '2026-12-03T08:00:00+01:00',
  puntoPartenza: 'Salerno',
  sede: { id: 3, nome: 'Campus' },
  postiOfferti: 3,
  postiDisponibili: 2,
  contributoIndicativoEuro: null,
  conducente: { id: 1, nome: 'Luca', cognome: 'Verdi' },
  richieste: [
    { id: 11, stato: 'Accettata', passeggero: { id: 2, nome: 'Anna', cognome: 'Bianchi' } },
    { id: 12, stato: 'InAttesa', passeggero: { id: 3, nome: 'Marco', cognome: 'Rossi' } },
  ],
};

function mostra(percorso) {
  return render(
    <FluentProvider theme={webLightTheme}>
      <MemoryRouter initialEntries={[percorso]}>
        <Percorso />
        <Routes>
          <Route path="/miei-viaggi" element={<IMieiViaggi />} />
          <Route path="/miei-viaggi/:id/modifica" element={<ModificaViaggio />} />
          <Route path="/miei-viaggi/:id/richieste" element={<RichiesteRicevute />} />
        </Routes>
      </MemoryRouter>
    </FluentProvider>,
  );
}

function Percorso() {
  const { pathname } = useLocation();
  return <output data-testid="percorso">{pathname}</output>;
}

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe('Gestione dei miei viaggi', () => {
  test('TC_TRIP_04.14 - IMieiViaggi: Modifica disattivato con richieste accettate', async () => {
    richiesta.mockResolvedValue({ attivi: [viaggio], conclusi: [] });
    mostra('/miei-viaggi');

    expect(await screen.findByText('Salerno → Campus')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Modifica' })).toBeDisabled();
    expect(
      screen.getByText('Non modificabile: ci sono prenotazioni accettate.'),
    ).toBeInTheDocument();
    expect(screen.getByText('Richieste in attesa: 1')).toBeInTheDocument();
  });

  test('IMieiViaggi: DELETE parte solo dopo la conferma nel Dialog', async () => {
    richiesta.mockImplementation((percorso, opzioni = {}) => (
      opzioni.metodo === 'DELETE'
        ? Promise.resolve(null)
        : Promise.resolve({ attivi: [{ ...viaggio, richieste: [] }], conclusi: [] })
    ));
    mostra('/miei-viaggi');
    await screen.findByText('Salerno → Campus');
    fireEvent.click(screen.getByRole('button', { name: 'Cancella' }));

    expect(await screen.findByRole('dialog')).toHaveTextContent(
      'Vuoi cancellare questo viaggio?',
    );
    expect(richiesta).not.toHaveBeenCalledWith(
      '/api/viaggi/7',
      { metodo: 'DELETE' },
    );
    fireEvent.click(screen.getByRole('button', { name: 'Annulla' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(richiesta).not.toHaveBeenCalledWith(
      '/api/viaggi/7',
      { metodo: 'DELETE' },
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancella' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Conferma' }));
    await waitFor(() => expect(richiesta).toHaveBeenCalledWith(
      '/api/viaggi/7',
      { metodo: 'DELETE' },
    ));
    expect(screen.queryByText('Salerno → Campus')).not.toBeInTheDocument();
  });

  test('IMieiViaggi: nasconde Modifica e Cancella sui viaggi conclusi', async () => {
    richiesta.mockResolvedValue({
      attivi: [],
      conclusi: [{ ...viaggio, stato: 'Concluso', richieste: [] }],
    });
    mostra('/miei-viaggi');

    expect(await screen.findByText('Salerno → Campus')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Modifica' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancella' })).not.toBeInTheDocument();
  });

  test('ModificaViaggio: invia i dati aggiornati e torna all’elenco', async () => {
    const modificabile = {
      ...viaggio,
      richieste: [viaggio.richieste[1]],
    };
    richiesta.mockImplementation((percorso, opzioni = {}) => {
      if (percorso === '/api/viaggi/miei') return Promise.resolve({ attivi: [modificabile], conclusi: [] });
      if (percorso === '/api/viaggi/pubblicazione') {
        return Promise.resolve({ postiMassimi: 4, sedi: [{ id: 3, nome: 'Campus' }] });
      }
      if (percorso === '/api/viaggi/7' && opzioni.metodo === 'PUT') return Promise.resolve(viaggio);
      throw new Error(`Richiesta inattesa: ${percorso}`);
    });
    mostra('/miei-viaggi/7/modifica');

    fireEvent.click(await screen.findByRole('button', { name: 'Salva modifiche' }));

    await waitFor(() => expect(richiesta).toHaveBeenCalledWith(
      '/api/viaggi/7',
      expect.objectContaining({ metodo: 'PUT' }),
    ));
    await waitFor(() => expect(screen.getByTestId('percorso')).toHaveTextContent(/^\/miei-viaggi$/));
  });

  test('TC_TRIP_04.08 - ModificaViaggio: errore API dataOraPartenza sotto i campi data/ora', async () => {
    const modificabile = { ...viaggio, richieste: [viaggio.richieste[1]] };
    const messaggio = 'La data e l’orario devono essere futuri';
    richiesta.mockImplementation((percorso, opzioni = {}) => {
      if (percorso === '/api/viaggi/miei') return Promise.resolve({ attivi: [modificabile], conclusi: [] });
      if (percorso === '/api/viaggi/pubblicazione') {
        return Promise.resolve({ postiMassimi: 4, sedi: [{ id: 3, nome: 'Campus' }] });
      }
      if (percorso === '/api/viaggi/7' && opzioni.metodo === 'PUT') {
        return Promise.reject(new ErroreValidazione([
          { campo: 'dataOraPartenza', messaggio },
        ]));
      }
      throw new Error(`Richiesta inattesa: ${percorso}`);
    });
    mostra('/miei-viaggi/7/modifica');

    fireEvent.click(await screen.findByRole('button', { name: 'Salva modifiche' }));

    const errore = await screen.findByText(messaggio);
    expect(errore).toBeInTheDocument();
    expect(screen.getByLabelText('Orario di partenza').compareDocumentPosition(errore)
      & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  test('RichiesteRicevute: mostra i pulsanti di risposta per le richieste in attesa', async () => {
    richiesta.mockResolvedValue({ attivi: [viaggio], conclusi: [] });
    mostra('/miei-viaggi/7/richieste');

    expect(await screen.findByText('Anna Bianchi')).toBeInTheDocument();
    expect(screen.getByText('Stato: Accettata')).toBeInTheDocument();
    expect(screen.getByText('Stato: In attesa')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Accetta' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Rifiuta' })).toBeInTheDocument();
  });
});
