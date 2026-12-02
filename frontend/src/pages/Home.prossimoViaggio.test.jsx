import { beforeEach, describe, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { UtenteProvider } from '../auth/UtenteContext.jsx';

vi.mock('../api/client.js', () => ({ richiesta: vi.fn() }));

import { richiesta } from '../api/client.js';
import Home from './Home.jsx';

const VIAGGIO_CONDUCENTE = {
  id: 10,
  dataOraPartenza: '2099-01-01T10:00:00+01:00',
  puntoPartenza: 'Salerno',
  sede: { nome: 'Campus di Fisciano' },
  postiDisponibili: 2,
  richieste: [{ stato: 'InAttesa' }, { stato: 'Accettata' }],
};

function mostraHome() {
  return render(
    <FluentProvider theme={webLightTheme}>
      <MemoryRouter>
        <UtenteProvider
          utenteIniziale={{
            ruolo: 'Membro',
            membro: { id: 5, nome: 'Luca' },
            organizzazione: { denominazione: 'Università degli Studi di Salerno' },
          }}
        >
          <Home />
        </UtenteProvider>
      </MemoryRouter>
    </FluentProvider>,
  );
}

function configuraApi({ viaggioConducente, richieste }) {
  richiesta.mockImplementation((percorso) => {
    if (percorso === '/api/sedi') {
      return Promise.resolve([{ id: 1, nome: 'Campus di Fisciano' }]);
    }
    if (percorso === '/api/viaggi/miei') {
      return Promise.resolve({
        attivi: viaggioConducente ? [VIAGGIO_CONDUCENTE] : [],
        conclusi: [],
      });
    }
    if (percorso === '/api/richieste/mie') {
      if (richieste instanceof Error) return Promise.reject(richieste);
      return Promise.resolve({ richieste: richieste ?? [] });
    }
    return Promise.reject(new Error(`Richiesta inattesa: ${percorso}`));
  });
}

describe('Home prossimo viaggio', () => {
  beforeEach(() => {
    richiesta.mockReset();
  });

  test('Home: dopo la pubblicazione il viaggio compare in «Il tuo prossimo viaggio» con il ruolo Conducente', async () => {
    configuraApi({ viaggioConducente: true });
    mostraHome();

    expect(await screen.findByText('Conducente')).toBeInTheDocument();
    expect(screen.getByText('Posti disponibili: 2')).toBeInTheDocument();
    expect(screen.getByText('Richieste in attesa: 1')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Gestisci richieste' })).toBeInTheDocument();
  });

  test('Home: se il caricamento delle richieste fallisce mostra comunque il viaggio da conducente', async () => {
    configuraApi({
      viaggioConducente: true,
      richieste: new Error('Richieste non disponibili'),
    });
    mostraHome();

    expect(await screen.findByText('Conducente')).toBeInTheDocument();
    expect(screen.getByText('Alcuni dati non sono disponibili.')).toBeInTheDocument();
    expect(screen.getByText('Richieste non disponibili')).toBeInTheDocument();
  });
});
