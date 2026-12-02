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

function configuraApi() {
  richiesta.mockImplementation((percorso, opzioni = {}) => (
    opzioni.metodo === 'POST'
      ? Promise.resolve({ id: 5, stato: 'Annullata' })
      : Promise.resolve({ richieste })
  ));
}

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

async function apriConferma() {
  await screen.findByText('Accettata');
  fireEvent.click(within(schedaDi('3 dicembre · 08:00'))
    .getByRole('button', { name: 'Annulla prenotazione' }));
  return screen.getByRole('dialog');
}

afterEach(() => vi.clearAllMocks());

describe('Le mie prenotazioni', () => {
  test('TC_TRIP_03.10 - LeMiePrenotazioni: badge per ogni richiesta e Annulla solo su V1 e V2', async () => {
    configuraApi();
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
    expect(within(schedaV2).getByRole('button', { name: 'Annulla prenotazione' }))
      .toBeInTheDocument();
    expect(within(schedaV1).getByRole('button', { name: 'Annulla prenotazione' }))
      .toBeInTheDocument();
    expect(within(schedaV3).queryByRole('button', { name: 'Annulla prenotazione' }))
      .not.toBeInTheDocument();
    expect(within(schedaV4).queryByRole('button', { name: 'Annulla prenotazione' }))
      .not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Annulla prenotazione' })).toHaveLength(2);
    expect(screen.getByRole('region', { name: 'Prenotazioni attive' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Storico prenotazioni' })).toBeInTheDocument();
    expect(screen.getByText('5 dicembre · 08:00')).toBeInTheDocument();
    expect(screen.getByText('28 novembre · 08:00')).toBeInTheDocument();

    fireEvent.click(within(schedaV1).getByRole('button', { name: 'Annulla prenotazione' }));
    const dialogo = screen.getByRole('dialog');
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Annulla prenotazione' }));

    await waitFor(() => {
      expect(within(schedaDi('3 dicembre · 08:00')).getByText('Annullata'))
        .toBeInTheDocument();
    });
    expect(richiesta).toHaveBeenCalledWith(
      '/api/richieste/5/annulla',
      { metodo: 'POST' },
    );
    expect(within(schedaDi('3 dicembre · 08:00'))
      .queryByRole('button', { name: 'Annulla prenotazione' }))
      .not.toBeInTheDocument();
    expect(within(schedaDi('5 dicembre · 08:00'))
      .getByRole('button', { name: 'Annulla prenotazione' }))
      .toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Annulla prenotazione' })).toHaveLength(1);
  });

  test('LeMiePrenotazioni: chiede conferma prima di annullare la prenotazione', async () => {
    configuraApi();
    mostraPagina();

    const dialogo = await apriConferma();
    expect(within(dialogo).getByText(/Vuoi annullare la prenotazione per Salerno/))
      .toBeInTheDocument();
    expect(richiesta).not.toHaveBeenCalledWith(
      '/api/richieste/5/annulla',
      { metodo: 'POST' },
    );

    fireEvent.click(within(dialogo).getByRole('button', { name: 'Annulla prenotazione' }));

    await waitFor(() => {
      expect(richiesta).toHaveBeenCalledWith(
        '/api/richieste/5/annulla',
        { metodo: 'POST' },
      );
    });
  });

  test('LeMiePrenotazioni: chiudendo la conferma non invia la richiesta', async () => {
    configuraApi();
    mostraPagina();

    const dialogo = await apriConferma();
    fireEvent.click(within(dialogo).getByRole('button', { name: 'Annulla' }));

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    expect(richiesta).not.toHaveBeenCalledWith(
      '/api/richieste/5/annulla',
      { metodo: 'POST' },
    );
  });
});
