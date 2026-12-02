import { afterEach, describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { MemoryRouter, Route, Routes } from 'react-router';

vi.mock('../../api/client.js', () => ({
  ErroreApi: class ErroreApi extends Error {},
  richiesta: vi.fn(),
}));

import { richiesta } from '../../api/client.js';
import IMieiViaggi from './IMieiViaggi.jsx';

const viaggioConducente = {
  id: 7,
  stato: 'Attivo',
  dataOraPartenza: '2026-12-03T08:00:00+01:00',
  puntoPartenza: 'Salerno',
  sede: { nome: 'Campus' },
  postiDisponibili: 2,
  richieste: [],
};

function viaggio(id, dataOraPartenza, puntoPartenza, stato = 'Attivo') {
  return {
    id,
    stato,
    dataOraPartenza,
    puntoPartenza,
    sede: { nome: 'Campus' },
    conducente: { nome: 'Anna', cognome: 'Bianchi' },
  };
}

function configuraApi({ viaggi = [viaggioConducente], richieste = [], erroreRichieste } = {}) {
  richiesta.mockImplementation((percorso) => {
    if (percorso === '/api/viaggi/miei') {
      return Promise.resolve({ attivi: viaggi, conclusi: [] });
    }
    if (percorso === '/api/richieste/mie') {
      return erroreRichieste
        ? Promise.reject(erroreRichieste)
        : Promise.resolve({ richieste });
    }
    throw new Error(`Richiesta inattesa: ${percorso}`);
  });
}

function mostra(percorso = '/miei-viaggi') {
  return render(
    <FluentProvider theme={webLightTheme}>
      <MemoryRouter initialEntries={[percorso]}>
        <Routes>
          <Route path="/miei-viaggi" element={<IMieiViaggi />} />
        </Routes>
      </MemoryRouter>
    </FluentProvider>,
  );
}

afterEach(() => vi.clearAllMocks());

describe('I miei viaggi: sezione passeggero', () => {
  test('IMieiViaggi: dopo l’accettazione il viaggio compare in «Come passeggero» › In programma', async () => {
    const accettata = {
      id: 21,
      stato: 'Accettata',
      viaggio: viaggio(2, '2026-12-05T08:00:00+01:00', 'Baronissi'),
    };
    configuraApi({ richieste: [accettata] });
    mostra('/miei-viaggi?vista=passeggero');

    expect(await screen.findByText('In programma')).toBeInTheDocument();
    expect(screen.getByText('Baronissi → Campus')).toBeInTheDocument();
    expect(screen.getByText('Accettata')).toBeInTheDocument();
    expect(screen.getByText('Con Anna Bianchi')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dettaglio viaggio' }))
      .toHaveAttribute('href', '/viaggi/2');
    expect(screen.getByRole('button', { name: 'Annulla prenotazione' }))
      .toBeInTheDocument();
  });

  test('IMieiViaggi: le richieste rifiutate e annullate non compaiono tra i viaggi del passeggero', async () => {
    configuraApi({
      richieste: [
        {
          id: 22,
          stato: 'Rifiutata',
          viaggio: viaggio(3, '2026-12-06T08:00:00+01:00', 'Fisciano'),
        },
        {
          id: 23,
          stato: 'Annullata',
          viaggio: viaggio(4, '2026-12-07T08:00:00+01:00', 'Fisciano'),
        },
      ],
    });
    mostra('/miei-viaggi?vista=passeggero');

    expect(await screen.findByText('Nessun viaggio come passeggero')).toBeInTheDocument();
    expect(screen.queryByText('Fisciano → Campus')).not.toBeInTheDocument();
    expect(screen.queryByText('Rifiutata')).not.toBeInTheDocument();
    expect(screen.queryByText('Annullata')).not.toBeInTheDocument();
    expect(screen.queryByText('In programma')).not.toBeInTheDocument();
  });

  test('IMieiViaggi: un errore sulle richieste non nasconde i viaggi da conducente', async () => {
    configuraApi({ erroreRichieste: new Error('Errore richieste') });
    mostra('/miei-viaggi');

    expect(await screen.findByText('Salerno → Campus')).toBeInTheDocument();
    expect(screen.getByText('Richieste in attesa: 0')).toBeInTheDocument();
    expect(screen.queryByText('Errore richieste')).not.toBeInTheDocument();
  });
});
