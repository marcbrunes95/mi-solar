import { describe, it, expect } from 'vitest';
import { ocupacioDesglossada } from '../src/proposta/normativa.js';

describe('ocupació 100/50/0 (criteri Marc, pendent arquitecte)', () => {
  it('desglossament correcte', () => {
    const o = ocupacioDesglossada({ tancat: 160, porxo: 20, garatge: 30 });
    expect(o.total).toBeCloseTo(170, 5);        // 160 + 10 + 0
    expect(o.pct).toBeCloseTo(170 / 820.56 * 100, 3);
    expect(o.dins).toBe(false);                  // 170 > 164,11
  });
  it('el garatge obert no computa', () => {
    const a = ocupacioDesglossada({ tancat: 150, porxo: 0, garatge: 0 });
    const b = ocupacioDesglossada({ tancat: 150, porxo: 0, garatge: 99 });
    expect(a.total).toBe(b.total);
  });
});
