import { describe, expect, test } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import RigaAzioni from './RigaAzioni.jsx';

describe('RigaAzioni', () => {
  test('RigaAzioni: mantiene l’ordine fornito e rende un solo pulsante primario', () => {
    render(
      <FluentProvider theme={webLightTheme}>
        <RigaAzioni
          azioni={[
            { etichetta: 'Indietro' },
            { etichetta: 'Salva' },
            { etichetta: 'Annulla' },
          ]}
          indicePrimaria={1}
        />
      </FluentProvider>,
    );

    const riga = screen.getByRole('button', { name: 'Indietro' }).parentElement;
    const pulsanti = within(riga).getAllByRole('button');
    expect(pulsanti.map((pulsante) => pulsante.textContent)).toEqual([
      'Indietro',
      'Salva',
      'Annulla',
    ]);
    expect(pulsanti.filter((pulsante) => pulsante.dataset.appearance === 'primary')).toHaveLength(1);
    expect(pulsanti[1]).toHaveAttribute('data-appearance', 'primary');
  });
});
