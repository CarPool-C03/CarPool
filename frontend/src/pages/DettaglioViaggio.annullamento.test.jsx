import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { MemoryRouter, Route, Routes } from 'react-router';
import { UtenteProvider } from '../auth/UtenteContext.jsx';

vi.mock('../api/client.js', () => ({ richiesta: vi.fn() }));

import { richiesta } from '../api/client.js';
import DettaglioViaggio from './DettaglioViaggio.jsx';

const utente = { ruolo: 'Membro', membro: { id: 4, nome: 'Anna' } };
class ResizeObserverMock { observe = vi.fn(); unobserve = vi.fn(); disconnect = vi.fn(); }

const viaggioBase = {
  id: 42,
  dataOraPartenza: '2026-12-03T08:00:00+01:00',
  puntoPartenza: 'Salerno, Piazza della Concordia',
  sede: { id: 1, nome: 'Campus di Fisciano' },
  postiOfferti: 3,
  postiDisponibili: 2,
  contributoIndicativoEuro: 3.5,
  stato: 'Attivo',
  conducente: { id: 7, nome: 'Luca', cognome: 'Verdi' },
};

function configuraApi({ erroreAnnulla, viaggioDopoAnnullamento } = {}) {
  let lettureViaggio = 0;
  richiesta.mockImplementation((percorso, opzioni = {}) => {
    const metodo = opzioni.metodo ?? 'GET';
    if (percorso === '/api/viaggi/42' && metodo === 'GET') {
      lettureViaggio += 1;
      if (viaggioDopoAnnullamento && lettureViaggio > 1) {
        return Promise.resolve(viaggioDopoAnnullamento);
      }
      return Promise.resolve(viaggioBase);
    }
    if (percorso === '/api/richieste/mie' && metodo === 'GET') {
      return Promise.resolve({
        richieste: [{ id: 11, stato: 'Accettata', viaggio: { id: viaggioBase.id } }],
      });
    }
    if (percorso === '/api/richieste/11/annulla' && metodo === 'POST') {
      return erroreAnnulla
        ? Promise.reject(erroreAnnulla)
        : Promise.resolve({ id: 11, stato: 'Annullata' });
    }
    throw new Error(`Richiesta inattesa: ${metodo} ${percorso}`);
  });
}

function mostraDettaglio(opzioni = {}) {
  configuraApi(opzioni);
  return render(
    <FluentProvider theme={webLightTheme}>
      <MemoryRouter initialEntries={['/viaggi/42']}>
        <UtenteProvider utenteIniziale={utente}>
          <Routes>
            <Route path="/viaggi/:id" element={<DettaglioViaggio />} />
          </Routes>
        </UtenteProvider>
      </MemoryRouter>
    </FluentProvider>,
  );
}

async function apriConferma() {
  fireEvent.click(await screen.findByRole('button', { name: 'Annulla prenotazione' }));
  return screen.getByRole('dialog');
}

beforeEach(() => vi.stubGlobal('ResizeObserver', ResizeObserverMock));
afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe('Dettaglio viaggio: annullamento prenotazione', () => {
  test('DettaglioViaggio: il passeggero annulla la prenotazione accettata e può richiedere di nuovo il posto', async () => {
    mostraDettaglio();
    expect(await screen.findByText('Accettata')).toBeInTheDocument();

    const dialogo = await apriConferma();
    expect(within(dialogo).getByText(/Vuoi annullare la prenotazione per Salerno/))
      .toBeInTheDocument();
    expect(richiesta).not.toHaveBeenCalledWith(
      '/api/richieste/11/annulla',
      { metodo: 'POST' },
    );

    fireEvent.click(within(dialogo).getByRole('button', { name: 'Annulla prenotazione' }));

    await waitFor(() => {
      expect(richiesta).toHaveBeenCalledWith(
        '/api/richieste/11/annulla',
        { metodo: 'POST' },
      );
    });
    expect(await screen.findByRole('button', { name: 'Richiedi posto' }))
      .toBeInTheDocument();
    expect(screen.queryByText('Accettata')).not.toBeInTheDocument();
  });

  test('DettaglioViaggio: mostra il messaggio 409 se il viaggio è concluso', async () => {
    const messaggio = 'Il viaggio è già concluso';
    const errore = Object.assign(new Error(messaggio), {
      stato: 409, codice: 'VIAGGIO_CONCLUSO', messaggio,
    });
    mostraDettaglio({
      erroreAnnulla: errore,
      viaggioDopoAnnullamento: { ...viaggioBase, stato: 'Concluso' },
    });
    expect(await screen.findByText('Accettata')).toBeInTheDocument();

    const dialogo = await apriConferma();
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Annulla prenotazione' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(messaggio);
    expect(await screen.findByText('Concluso')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Annulla prenotazione' }))
        .not.toBeInTheDocument();
    });
  });
});
