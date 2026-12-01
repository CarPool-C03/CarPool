import { beforeEach, describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { MemoryRouter, Route, Routes } from 'react-router';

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

function mostraRicerca(
  percorso = '/ricerca?zona=Salerno&sedeId=1&data=2026-12-03&orarioMinimo=08%3A00',
) {
  return render(
    <FluentProvider theme={webLightTheme}>
      <MemoryRouter initialEntries={[percorso]}>
        <Routes>
          <Route path="/ricerca" element={<Ricerca />} />
        </Routes>
      </MemoryRouter>
    </FluentProvider>,
  );
}

describe('Ricerca', () => {
  beforeEach(() => {
    richiesta.mockReset();
    richiesta.mockImplementation((percorso) => {
      if (percorso === '/api/sedi') {
        return Promise.resolve([{ id: 1, nome: 'Campus di Fisciano' }]);
      }
      if (percorso.startsWith('/api/viaggi/ricerca?')) {
        return Promise.resolve({
          viaggi: [{
            id: 42,
            dataOraPartenza: '2026-12-03T08:00:00+01:00',
            puntoPartenza: 'Salerno, Piazza della Concordia',
            sede: { id: 1, nome: 'Campus di Fisciano' },
            postiOfferti: 3,
            postiDisponibili: 2,
            contributoIndicativoEuro: null,
            stato: 'Attivo',
            conducente: { id: 7, nome: 'Luca', cognome: 'Verdi' },
          }],
        });
      }
      throw new Error(`Richiesta inattesa: ${percorso}`);
    });
  });

  test('Ricerca: mostra Contributo non indicato quando manca', async () => {
    mostraRicerca();

    expect(await screen.findByText('Contributo non indicato')).toBeInTheDocument();
    expect(screen.getByText('Posti disponibili: 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dettaglio viaggio' })).toBeInTheDocument();
  });

  test('TC_TRIP_02.03 - mostra il messaggio di ricerca vuota senza schede viaggio', async () => {
    richiesta
      .mockResolvedValueOnce([{ id: 1, nome: 'Campus di Fisciano' }])
      .mockResolvedValueOnce({ viaggi: [] });
    mostraRicerca('/ricerca');

    const sede = await screen.findByRole('option', { name: 'Campus di Fisciano' });
    fireEvent.change(screen.getByLabelText('Zona di partenza'), { target: { value: 'Salerno' } });
    fireEvent.change(screen.getByLabelText('Sede di destinazione'), { target: { value: sede.value } });
    fireEvent.change(screen.getByLabelText('Data'), { target: { value: '2026-12-03' } });
    fireEvent.change(screen.getByLabelText('Orario minimo'), { target: { value: '08:00' } });
    fireEvent.click(screen.getByRole('button', { name: 'Cerca' }));

    expect(await screen.findByText('Nessun viaggio disponibile per i filtri inseriti')).toBeVisible();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect(richiesta).toHaveBeenLastCalledWith(
      '/api/viaggi/ricerca?zona=Salerno&sedeId=1&data=2026-12-03&orarioMinimo=08%3A00',
    );
  });

  test.each([
    ['TC_TRIP_02.04', 'i soli viaggi compatibili sono inattivi'],
    ['TC_TRIP_02.05', 'il solo viaggio compatibile è al completo'],
  ])('%s - mostra il messaggio quando %s', async () => {
    richiesta.mockResolvedValueOnce([{ id: 1, nome: 'Campus di Fisciano' }]);
    richiesta.mockResolvedValueOnce({ viaggi: [] });

    mostraRicerca();

    expect(await screen.findByText('Nessun viaggio disponibile per i filtri inseriti'))
      .toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dettaglio viaggio' })).not.toBeInTheDocument();
  });
});
