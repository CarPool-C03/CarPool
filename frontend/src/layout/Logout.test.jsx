// TC_AUTH_02.07 (docs/test/cp_UC_AUTH_02.md): dopo la disconnessione si vede la pagina iniziale (RF_AUTH_05).
import { afterEach, describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { UtenteProvider } from '../auth/UtenteContext.jsx';
import Layout from './Layout.jsx';

const MEMBRO = {
  ruolo: 'Membro',
  membro: { nome: 'Luca' },
  organizzazione: { denominazione: 'Università degli Studi di Salerno' },
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Disconnessione', () => {
  test('TC_AUTH_02.07 - Logout: chiama l’API e mostra la pagina iniziale', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal('fetch', fetch);

    render(
      <FluentProvider theme={webLightTheme}>
        <MemoryRouter initialEntries={['/home']}>
          <UtenteProvider utenteIniziale={MEMBRO}>
            <Layout>
              <Routes>
                <Route path="/" element={<p>Pagina iniziale</p>} />
                <Route path="/home" element={<p>Home del Membro</p>} />
              </Routes>
            </Layout>
          </UtenteProvider>
        </MemoryRouter>
      </FluentProvider>,
    );

    expect(screen.getByText('Home del Membro')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Esci' }));

    expect(await screen.findByText('Pagina iniziale')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/logout'),
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );
    expect(screen.getByRole('link', { name: 'Accedi' })).toBeInTheDocument();
  });
});
