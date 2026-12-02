import {
  afterEach,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from 'vitest';
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { FluentProvider, webLightTheme } from '@fluentui/react-components';
import { MemoryRouter } from 'react-router';

vi.mock('../../api/client.js', () => ({
  ErroreValidazione: class ErroreValidazione extends Error {
    constructor(errori) {
      super('Dati non validi');
      this.errori = errori;
    }
  },
  richiesta: vi.fn(),
}));

import { richiesta } from '../../api/client.js';
import Report from './Report.jsx';

class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

window.ResizeObserver = ResizeObserverMock;

const REPORT = {
  sede: { id: 1, nome: 'Campus di Fisciano' },
  dal: '2025-12-02',
  al: '2026-12-02',
  totali: { viaggiCondivisi: 3, postiOfferti: 9, passeggeriTrasportati: 3 },
  mesi: [{
    mese: '2026-10',
    viaggiCondivisi: 3,
    postiOfferti: 9,
    passeggeriTrasportati: 3,
  }],
  avviso: null,
};

function renderReport() {
  return render(
    <FluentProvider theme={webLightTheme}>
      <MemoryRouter>
        <Report />
      </MemoryRouter>
    </FluentProvider>,
  );
}

function genera() {
  fireEvent.click(screen.getByRole('button', { name: 'Genera report' }));
}

describe('Report', () => {
  let rispostaReport;

  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date('2026-12-02T12:00:00+01:00'));
    rispostaReport = structuredClone(REPORT);
    richiesta.mockReset();
    richiesta.mockImplementation((percorso) => {
      if (percorso === '/api/sedi') {
        return Promise.resolve([{ id: 1, nome: 'Campus di Fisciano' }]);
      }
      if (percorso.startsWith('/api/report?')) {
        const parametri = new URL(percorso, 'http://localhost').searchParams;
        return Promise.resolve({
          ...rispostaReport,
          dal: parametri.get('dal'),
          al: parametri.get('al'),
        });
      }
      throw new Error(`Richiesta inattesa: ${percorso}`);
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  test('Report: precompila il periodo con gli ultimi 12 mesi e limita le date a oggi', async () => {
    renderReport();

    const dal = screen.getByLabelText('Data di inizio');
    const al = screen.getByLabelText('Data di fine');
    expect(dal).toHaveValue('2025-12-02');
    expect(al).toHaveValue('2026-12-02');
    expect(dal).toHaveAttribute('max', '2026-12-02');
    expect(al).toHaveAttribute('max', '2026-12-02');
    await waitFor(() => {
      expect(screen.getByLabelText("Sede dell'organizzazione")).toHaveValue('1');
    });
  });

  test('Report: mostra sede e periodo del report generato', async () => {
    renderReport();
    await waitFor(() => {
      expect(screen.getByLabelText("Sede dell'organizzazione")).toHaveValue('1');
    });

    genera();

    expect(
      await screen.findByText('Campus di Fisciano · dal 02/12/2025 al 02/12/2026'),
    ).toBeInTheDocument();
  });

  test('Report: con un periodo senza viaggi mostra solo l\'avviso e la spiegazione sui viaggi conclusi', async () => {
    rispostaReport = {
      ...rispostaReport,
      totali: { viaggiCondivisi: 0, postiOfferti: 0, passeggeriTrasportati: 0 },
      mesi: [],
      avviso: 'Nel periodo non risultano viaggi condivisi per la sede indicata',
    };
    renderReport();
    await waitFor(() => {
      expect(screen.getByLabelText("Sede dell'organizzazione")).toHaveValue('1');
    });

    genera();

    expect(await screen.findByText('Nessun viaggio nel periodo')).toBeInTheDocument();
    expect(screen.getByText(/Il report conta solo i viaggi conclusi/)).toBeInTheDocument();
    expect(screen.getByText(/Nel periodo non risultano viaggi condivisi/)).toBeInTheDocument();
    expect(screen.queryByText('Totali')).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  test('Report: mostra i mesi come «ottobre 2026»', async () => {
    renderReport();
    await waitFor(() => {
      expect(screen.getByLabelText("Sede dell'organizzazione")).toHaveValue('1');
    });

    genera();

    expect(await screen.findByText('ottobre 2026')).toBeInTheDocument();
    expect(screen.queryByText('2026-10')).not.toBeInTheDocument();
  });

  test('Report: modificando il modulo dopo la generazione avvisa che i valori non sono aggiornati', async () => {
    renderReport();
    await waitFor(() => {
      expect(screen.getByLabelText("Sede dell'organizzazione")).toHaveValue('1');
    });
    genera();
    await screen.findByText('Risultati del report');

    fireEvent.change(screen.getByLabelText('Data di fine'), {
      target: { value: '2026-11-30' },
    });

    expect(
      screen.getByText(/I valori si riferiscono al report generato/),
    ).toBeInTheDocument();
  });
});
