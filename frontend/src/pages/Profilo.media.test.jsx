import { afterEach, expect, test, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { MemoryRouter } from 'react-router';
import Profilo from './Profilo.jsx';

afterEach(() => vi.unstubAllGlobals());

function mostraProfilo(valutazioneMedia) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true, status: 200,
    json: async () => ({
      nome: 'Luca', cognome: 'Verdi', email: 'luca@example.test',
      organizzazione: { denominazione: 'Università di prova' },
      veicolo: null, valutazioneMedia,
    }),
  }));
  render(
    <FluentProvider theme={webLightTheme}>
      <MemoryRouter initialEntries={['/profilo']}><Profilo /></MemoryRouter>
    </FluentProvider>,
  );
}

test.each([[4, '4,00'], [5, '5,00'], [4.5, '4,50'], [4.33, '4,33']])(
  'TC_SYS.13 - il Profilo mostra la media %s come %s', async (media, attesa) => {
    mostraProfilo(media);
    expect(await screen.findByText('Valutazione media')).toBeInTheDocument();
    expect(screen.getByText(attesa)).toBeInTheDocument();
  },
);

test('TC_AUTH_03.06 - nessuna valutazione: non inventa una media zero', async () => {
  mostraProfilo(null);
  await screen.findByText('luca@example.test');
  expect(screen.queryByText('Valutazione media')).not.toBeInTheDocument();
  expect(screen.queryByText('0,00')).not.toBeInTheDocument();
});
