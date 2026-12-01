import { afterEach, describe, expect, test, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { MemoryRouter } from 'react-router';

vi.mock('../api/client.js', () => ({ richiesta: vi.fn() }));

import { richiesta } from '../api/client.js';
import LeMiePrenotazioni from './LeMiePrenotazioni.jsx';

const richieste = [
  {
    id: 6,
    stato: 'Accettata',
    viaggio: {
      id: 2,
      stato: 'Attivo',
      dataOraPartenza: '2026-12-05T08:00:00+01:00',
      puntoPartenza: 'Baronissi',
      sede: { nome: 'Campus di Fisciano' },
      conducente: { nome: 'Anna', cognome: 'Bianchi' },
    },
  },
  {
    id: 5,
    stato: 'InAttesa',
    viaggio: {
      id: 1,
      stato: 'Attivo',
      dataOraPartenza: '2026-12-03T08:00:00+01:00',
      puntoPartenza: 'Salerno',
      sede: { nome: 'Campus di Fisciano' },
      conducente: { nome: 'Luca', cognome: 'Verdi' },
    },
  },
  {
    id: 7,
    stato: 'Rifiutata',
    viaggio: {
      id: 3,
      stato: 'Concluso',
      dataOraPartenza: '2026-11-28T08:00:00+01:00',
      puntoPartenza: 'Salerno',
      sede: { nome: 'Campus di Fisciano' },
      conducente: { nome: 'Marco', cognome: 'Russo' },
    },
  },
  {
    id: 8,
    stato: 'Completata',
    viaggio: {
      id: 4,
      stato: 'Concluso',
      dataOraPartenza: '2026-11-20T08:00:00+01:00',
      puntoPartenza: 'Salerno',
      sede: { nome: 'Campus di Fisciano' },
      conducente: { nome: 'Marco', cognome: 'Russo' },
    },
  },
];

function mostraPagina() {
  return render(
    <FluentProvider theme={webLightTheme}>
      <MemoryRouter>
        <LeMiePrenotazioni />
      </MemoryRouter>
    </FluentProvider>,
  );
}

function schedaDi(testo) {
  return screen.getByText(testo).closest('.fui-Card');
}

afterEach(() => vi.clearAllMocks());

describe('Le mie prenotazioni', () => {
  test('TC_TRIP_03.10 - LeMiePrenotazioni: badge per ogni richiesta e Annulla solo su V1 e V2', async () => {
    richiesta.mockImplementation((percorso, opzioni = {}) => (
      opzioni.metodo === 'POST'
        ? Promise.resolve({ id: 5, stato: 'Annullata' })
        : Promise.resolve({ richieste })
    ));
    mostraPagina();

    expect(await screen.findByText('Accettata')).toBeInTheDocument();
    expect(screen.getByText('In attesa')).toBeInTheDocument();
    expect(screen.getByText('Rifiutata')).toBeInTheDocument();
    expect(screen.getByText('Completata')).toBeInTheDocument();
    for (const etichetta of ['Accettata', 'In attesa', 'Rifiutata', 'Completata']) {
      expect(screen.getByText(etichetta).closest('.fui-Badge')).toBeInTheDocument();
    }

    const schedaV2 = schedaDi('5 dicembre · 08:00');
    const schedaV1 = schedaDi('3 dicembre · 08:00');
    const schedaV3 = schedaDi('28 novembre · 08:00');
    const schedaV4 = schedaDi('20 novembre · 08:00');
    expect(within(schedaV2).getByRole('button', { name: 'Annulla' }))
      .toBeInTheDocument();
    expect(within(schedaV1).getByRole('button', { name: 'Annulla' }))
      .toBeInTheDocument();
    expect(within(schedaV3).queryByRole('button', { name: 'Annulla' }))
      .not.toBeInTheDocument();
    expect(within(schedaV4).queryByRole('button', { name: 'Annulla' }))
      .not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Annulla' })).toHaveLength(2);

    fireEvent.click(within(schedaV1).getByRole('button', { name: 'Annulla' }));

    await waitFor(() => {
      expect(within(schedaV1).getByText('Annullata')).toBeInTheDocument();
    });
    expect(richiesta).toHaveBeenCalledWith(
      '/api/richieste/5/annulla',
      { metodo: 'POST' },
    );
    expect(within(schedaV1).queryByRole('button', { name: 'Annulla' }))
      .not.toBeInTheDocument();
    expect(within(schedaV2).getByRole('button', { name: 'Annulla' }))
      .toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Annulla' })).toHaveLength(1);
  });
});
