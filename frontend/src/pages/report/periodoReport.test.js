import { describe, expect, test } from 'vitest';
import { formattaData, meseMostrato, periodoPredefinito } from './periodoReport.js';

describe('periodoReport', () => {
  test("periodoReport: dal 31 marzo, 12 mesi prima, è il 31 marzo dell'anno precedente", () => {
    expect(periodoPredefinito('2026-03-31')).toEqual({
      dal: '2025-03-31',
      al: '2026-03-31',
    });
  });

  test('periodoReport: formatta le date come gg/mm/aaaa', () => {
    expect(formattaData('2026-10-01')).toBe('01/10/2026');
  });

  test('periodoReport: mostra il mese in italiano senza spostarlo di fuso', () => {
    expect(meseMostrato('2026-10')).toBe('ottobre 2026');
  });
});
