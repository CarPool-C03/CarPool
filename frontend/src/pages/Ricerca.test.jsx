import { beforeEach, describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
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

const viaggio = {
  id: 42,
  dataOraPartenza: '2026-12-03T08:00:00+01:00',
  puntoPartenza: 'Salerno, Piazza della Concordia',
  sede: { id: 1, nome: 'Campus di Fisciano' },
  postiOfferti: 3,
  postiDisponibili: 2,
  contributoIndicativoEuro: null,
  stato: 'Attivo',
  conducente: { id: 7, nome: 'Luca', cognome: 'Verdi' },
};

function rispostaTabella(viaggi = [viaggio]) {
  return { viaggi, pagina: 1, dimensionePagina: 10, totale: viaggi.length };
}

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
      if (percorso.startsWith('/api/viaggi/disponibili?')) {
        return Promise.resolve(rispostaTabella());
      }
      if (percorso.startsWith('/api/viaggi/ricerca?')) {
        return Promise.resolve({ viaggi: [viaggio] });
      }
      throw new Error(`Richiesta inattesa: ${percorso}`);
    });
  });

  test('TC_TRIP_02.07 - mostra posti e contributi sulle schede dei due viaggi', async () => {
    const sede = { id: 1, nome: 'Campus di Fisciano' };
    const primoViaggio = {
      id: 42,
      dataOraPartenza: '2026-12-03T08:00:00+01:00',
      puntoPartenza: 'Salerno, Piazza della Concordia',
      sede,
      postiOfferti: 3,
      postiDisponibili: 1,
      contributoIndicativoEuro: 3.5,
      stato: 'Attivo',
      conducente: { id: 7, nome: 'Luca', cognome: 'Verdi' },
    };
    const secondoViaggio = {
      ...primoViaggio,
      id: 43,
      dataOraPartenza: '2026-12-03T08:30:00+01:00',
      postiOfferti: 4,
      postiDisponibili: 4,
      contributoIndicativoEuro: null,
    };
    richiesta.mockImplementation((percorso) => {
      if (percorso === '/api/sedi') return Promise.resolve([sede]);
      if (percorso.startsWith('/api/viaggi/disponibili?')) {
        return Promise.resolve(rispostaTabella([primoViaggio]));
      }
      if (percorso.startsWith('/api/viaggi/ricerca?')) {
        return Promise.resolve({ viaggi: [primoViaggio, secondoViaggio] });
      }
      throw new Error(`Richiesta inattesa: ${percorso}`);
    });

    mostraRicerca();

    const dettagli = await screen.findAllByRole('button', { name: 'Dettaglio viaggio' });
    const schede = dettagli.map((pulsante) => pulsante.closest('article'));
    expect(schede).toHaveLength(2);
    expect(within(schede[0]).getByText('Posti disponibili: 1')).toBeVisible();
    expect(within(schede[0]).getByText(/Contributo indicativo: 3,50\s*€/)).toBeVisible();
    expect(within(schede[1]).getByText('Posti disponibili: 4')).toBeVisible();
    expect(within(schede[1]).getByText('Contributo non indicato')).toBeVisible();
  });

  test('Ricerca: mostra Contributo non indicato quando manca', async () => {
    mostraRicerca();

    expect(await screen.findByText('Contributo non indicato')).toBeInTheDocument();
    expect(screen.getByText('Posti disponibili: 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dettaglio viaggio' })).toBeInTheDocument();
  });

  test('TC_TRIP_02.03 - mostra il messaggio di ricerca vuota senza schede viaggio', async () => {
    richiesta.mockImplementation((percorso) => {
      if (percorso === '/api/sedi') {
        return Promise.resolve([{ id: 1, nome: 'Campus di Fisciano' }]);
      }
      if (percorso.startsWith('/api/viaggi/disponibili?')) {
        return Promise.resolve(rispostaTabella([]));
      }
      if (percorso.startsWith('/api/viaggi/ricerca?')) {
        return Promise.resolve({ viaggi: [] });
      }
      throw new Error(`Richiesta inattesa: ${percorso}`);
    });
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
    richiesta.mockImplementation((percorso) => {
      if (percorso === '/api/sedi') {
        return Promise.resolve([{ id: 1, nome: 'Campus di Fisciano' }]);
      }
      if (percorso.startsWith('/api/viaggi/disponibili?')) {
        return Promise.resolve(rispostaTabella());
      }
      if (percorso.startsWith('/api/viaggi/ricerca?')) {
        return Promise.resolve({ viaggi: [] });
      }
      throw new Error(`Richiesta inattesa: ${percorso}`);
    });

    mostraRicerca();

    expect(await screen.findByText('Nessun viaggio disponibile per i filtri inseriti'))
      .toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dettaglio viaggio' })).not.toBeInTheDocument();
  });
});
