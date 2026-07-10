import { describe, it, expect } from 'vitest';
import { TOPO_BOUNDARY, TOPO_POINTS } from '../src/topo.js';

describe('dades topogràfiques', () => {
  it('límit i punts carregats', () => {
    expect(TOPO_BOUNDARY.length).toBeGreaterThanOrEqual(18);
    expect(TOPO_POINTS.length).toBe(94);
  });
  it('el cantó C (rampa) té el punt real 148,74 al vèrtex', () => {
    const C = TOPO_BOUNDARY[TOPO_BOUNDARY.length - 1];
    const near = TOPO_POINTS.map(p => ({ h: p.h, d: Math.hypot(p.x - C.x, p.z - C.z) }))
      .sort((a, b) => a.d - b.d)[0];
    expect(near.d).toBeLessThan(0.3);
    expect(near.h).toBeCloseTo(148.74, 1);
  });
});
