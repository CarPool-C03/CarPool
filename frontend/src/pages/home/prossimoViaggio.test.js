import { describe, expect, test } from 'vitest';
import { prossimoViaggio } from './prossimoViaggio.js';

const ADESSO = new Date('2026-12-02T08:00:00+01:00').getTime();

describe('prossimoViaggio', () => {
  test('prossimoViaggio: sceglie il viaggio da conducente se parte prima della prenotazione accettata', () => {
    const risultato = prossimoViaggio({
      viaggiConducente: {
        attivi: [
          { id: 1, dataOraPartenza: '2026-12-03T07:00:00+01:00' },
        ],
        conclusi: [],
      },
      richieste: [
        {
          stato: 'Accettata',
          viaggio: {
            id: 2,
            stato: 'Attivo',
            dataOraPartenza: '2026-12-03T08:00:00+01:00',
          },
        },
      ],
      adesso: ADESSO,
    });

    expect(risultato).toMatchObject({ ruolo: 'Conducente', viaggio: { id: 1 } });
  });

  test('prossimoViaggio: ignora i viaggi già partiti e le richieste non accettate', () => {
    const risultato = prossimoViaggio({
      viaggiConducente: {
        attivi: [
          { id: 1, dataOraPartenza: '2026-12-02T07:00:00+01:00' },
        ],
        conclusi: [],
      },
      richieste: [
        {
          stato: 'InAttesa',
          viaggio: {
            id: 2,
            stato: 'Attivo',
            dataOraPartenza: '2026-12-02T09:00:00+01:00',
          },
        },
        {
          stato: 'Accettata',
          viaggio: {
            id: 3,
            stato: 'Attivo',
            dataOraPartenza: '2026-12-02T10:00:00+01:00',
          },
        },
        {
          stato: 'Accettata',
          viaggio: {
            id: 4,
            stato: 'Concluso',
            dataOraPartenza: '2026-12-02T11:00:00+01:00',
          },
        },
      ],
      adesso: ADESSO,
    });

    expect(risultato).toMatchObject({ ruolo: 'Passeggero', viaggio: { id: 3 } });
  });
});
