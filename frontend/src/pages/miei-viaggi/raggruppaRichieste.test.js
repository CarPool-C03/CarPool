import { describe, expect, test } from 'vitest';
import { raggruppaRichieste } from './raggruppaRichieste.js';

function richiesta(id, stato, dataOraPartenza, statoViaggio = 'Attivo') {
  return {
    id,
    stato,
    viaggio: { id: id * 10, stato: statoViaggio, dataOraPartenza },
  };
}

describe('raggruppaRichieste', () => {
  test('raggruppaRichieste: ordina gli accettati per partenza crescente e i completati per partenza decrescente', () => {
    const richieste = [
      richiesta(1, 'Accettata', '2026-12-05T08:00:00+01:00'),
      richiesta(2, 'Accettata', '2026-12-03T08:00:00+01:00'),
      richiesta(3, 'Completata', '2026-11-20T08:00:00+01:00', 'Concluso'),
      richiesta(4, 'Completata', '2026-11-28T08:00:00+01:00', 'Concluso'),
      richiesta(5, 'InAttesa', '2026-12-04T08:00:00+01:00'),
      richiesta(6, 'Rifiutata', '2026-12-06T08:00:00+01:00'),
      richiesta(7, 'Annullata', '2026-12-07T08:00:00+01:00'),
      richiesta(8, 'Accettata', '2026-12-01T08:00:00+01:00', 'Concluso'),
    ];

    const risultato = raggruppaRichieste(richieste);

    expect(risultato.inProgramma.map((elemento) => elemento.id)).toEqual([2, 1]);
    expect(risultato.inAttesa.map((elemento) => elemento.id)).toEqual([5]);
    expect(risultato.completati.map((elemento) => elemento.id)).toEqual([4, 3]);
    expect(risultato).not.toHaveProperty('rifiutate');
  });
});
