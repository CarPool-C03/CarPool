import { beforeEach, describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';

vi.mock('../api/client.js', () => ({
  ErroreValidazione: class ErroreValidazione extends Error {
    constructor(errori) {
      super('Dati non validi');
      this.errori = errori;
    }
  },
  richiesta: vi.fn(),
}));

import { richiesta } from '../api/client.js';
import Ricerca from './Ricerca.jsx';

const FILTRI = 'zona=Salerno&sedeId=1&data=2026-12-03&orarioMinimo=08%3A00';

function creaViaggi(quantita) {
  return Array.from({ length: quantita }, (_, indice) => ({
    id: indice + 1,
    dataOraPartenza: `2026-12-03T${String(8 + Math.floor(indice / 6)).padStart(2, '0')}:${String(indice % 6).padStart(2, '0')}:00+01:00`,
    puntoPartenza: `Partenza ${indice + 1}`,
    sede: { id: 1, nome: 'Campus di Fisciano' },
    postiOfferti: 3,
    postiDisponibili: 2,
    contributoIndicativoEuro: null,
    stato: 'Attivo',
    conducente: { id: 7, nome: 'Luca', cognome: 'Verdi' },
  }));
}

function Percorso() {
  const { search } = useLocation();
  return <output data-testid="percorso">{search}</output>;
}

function mostraRicerca(percorso = '/ricerca') {
  return render(
    <FluentProvider theme={webLightTheme}>
      <MemoryRouter initialEntries={[percorso]}>
        <Percorso />
        <Routes>
          <Route path="/ricerca" element={<Ricerca />} />
        </Routes>
      </MemoryRouter>
    </FluentProvider>,
  );
}

function preparaApi(viaggi = creaViaggi(11)) {
  richiesta.mockImplementation((percorso) => {
    if (percorso === '/api/sedi') {
      return Promise.resolve([{ id: 1, nome: 'Campus di Fisciano' }]);
    }
    if (percorso.startsWith('/api/viaggi/disponibili?')) {
      const pagina = Number(new URLSearchParams(percorso.split('?')[1]).get('pagina'));
      return Promise.resolve({
        viaggi: pagina === 1 ? viaggi.slice(0, 10) : viaggi.slice(10),
        pagina,
        dimensionePagina: 10,
        totale: viaggi.length,
      });
    }
    if (percorso.startsWith('/api/viaggi/ricerca?')) {
      return Promise.resolve({ viaggi: viaggi.slice(0, 1) });
    }
    throw new Error(`Richiesta inattesa: ${percorso}`);
  });
}

describe('Ricerca viaggi disponibili', () => {
  beforeEach(() => {
    richiesta.mockReset();
    preparaApi();
  });

  test('Ricerca: la tabella mostra zona, sede, data e orario', async () => {
    mostraRicerca();

    const tabella = await screen.findByRole('table', { name: 'Tutti i viaggi disponibili' });
    expect(within(tabella).getAllByRole('columnheader')).toHaveLength(4);
    const riga = within(tabella).getAllByRole('row')[1];
    expect(
      within(riga).getByRole('link', { name: 'Dettaglio del viaggio da Partenza 1' }),
    ).toHaveAttribute('href', '/viaggi/1');
    expect(within(riga).getByText('Partenza 1')).toBeVisible();
    expect(within(riga).getByText('Campus di Fisciano')).toBeVisible();
    expect(within(riga).getByText('03/12/2026')).toBeVisible();
    expect(within(riga).getByText('08:00')).toBeVisible();
  });

  test('Ricerca: i viaggi disponibili arrivano da /api/viaggi/disponibili con pagina 1', async () => {
    mostraRicerca();

    await screen.findByRole('table', { name: 'Tutti i viaggi disponibili' });
    expect(richiesta).toHaveBeenCalledWith('/api/viaggi/disponibili?pagina=1');
  });

  test('Ricerca: Successiva richiede la pagina 2 e mostra l\'undicesimo viaggio', async () => {
    mostraRicerca();

    await screen.findByRole('table', { name: 'Tutti i viaggi disponibili' });
    fireEvent.click(screen.getByRole('button', { name: 'Successiva' }));

    expect(await screen.findByText('Partenza 11')).toBeVisible();
    expect(richiesta).toHaveBeenCalledWith('/api/viaggi/disponibili?pagina=2');
    expect(screen.getByText('Pagina 2 di 2')).toBeVisible();
  });

  test('Ricerca: il cambio pagina non perde i filtri inseriti', async () => {
    mostraRicerca(`/ricerca?${FILTRI}`);

    await screen.findByRole('table', { name: 'Tutti i viaggi disponibili' });
    fireEvent.click(screen.getByRole('button', { name: 'Successiva' }));

    await waitFor(() => {
      expect(screen.getByTestId('percorso').textContent).toContain('pagina=2');
    });
    expect(screen.getByTestId('percorso').textContent).toContain('zona=Salerno');
    expect(screen.getByLabelText('Zona di partenza')).toHaveValue('Salerno');
  });

  test('Ricerca: senza filtri non chiama /api/viaggi/ricerca', async () => {
    mostraRicerca();

    await screen.findByRole('table', { name: 'Tutti i viaggi disponibili' });
    expect(richiesta).not.toHaveBeenCalledWith(
      expect.stringContaining('/api/viaggi/ricerca?'),
    );
  });

  test('Ricerca: Azzera filtri torna a mostrare la tabella completa', async () => {
    mostraRicerca(`/ricerca?${FILTRI}`);

    expect(await screen.findByText('Risultati della ricerca')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Azzera filtri' }));

    expect(await screen.findByRole('table', { name: 'Tutti i viaggi disponibili' }))
      .toBeVisible();
    expect(screen.queryByText('Risultati della ricerca')).not.toBeInTheDocument();
    expect(screen.getByTestId('percorso').textContent).toBe('');
  });
});
