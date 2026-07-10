import { describe, it, expect } from 'vitest';
import { ROOMS, planAreas, planFootprints } from '../src/proposta/casa1p.js';

describe('casa 1 planta (programa Marc)', () => {
  it('suma interior ≈ 145 m² (±8 pel pas real)', () => {
    expect(Math.abs(planAreas().interior - 145)).toBeLessThanOrEqual(8);
  });
  it('exteriors: porxo 20, garatge 30, traster 8 (±1)', () => {
    const a = planAreas();
    expect(a.porxo).toBeCloseTo(20, 0);
    expect(a.garatge).toBeCloseTo(30, 0);
    expect(a.traster).toBeCloseTo(8, 0);
  });
  it('cap habitació degenerada i totes les del programa presents', () => {
    const noms = ROOMS.map(r => r.id);
    for (const id of ['suite', 'vestidor', 'bany-suite', 'bany-2', 'despatx', 'hab-1', 'hab-2',
      'cuina', 'menjador', 'rebost', 'safareig', 'instal', 'pas', 'porxo', 'garatge', 'traster'])
      expect(noms).toContain(id);
    for (const r of ROOMS) { expect(r.x1).toBeGreaterThan(r.x0); expect(r.z1).toBeGreaterThan(r.z0); }
  });
});
