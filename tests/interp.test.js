import { describe, it, expect } from 'vitest';
import { idwLocal } from '../src/interp.js';
import { TOPO_POINTS, TOPO_BOUNDARY } from '../src/topo.js';

describe('idwLocal', () => {
  it('clava un punt exacte (cantó C = 148,74)', () => {
    const C = TOPO_BOUNDARY[TOPO_BOUNDARY.length - 1];
    expect(idwLocal(TOPO_POINTS, C.x, C.z)).toBeCloseTo(148.74, 1);
  });
  it('no suavitza cap a valors llunyans (cantó B ~146,6)', () => {
    const B = TOPO_BOUNDARY[1];
    const h = idwLocal(TOPO_POINTS, B.x, B.z);
    expect(h).toBeGreaterThan(146.3);
    expect(h).toBeLessThan(147.1);
  });
});
