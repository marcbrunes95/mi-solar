import { describe, it, expect, beforeAll } from 'vitest';
import { buildPlot } from '../src/parcela.js';
import { buildDEM } from '../src/terrain.js';
import { S, DEFAULTS } from '../src/state.js';
import { rampAxis, rampH0, rampProfile, rampHeightAt, rampLandingS } from '../src/proposta/rampa.js';
import { TOPO_BOUNDARY } from '../src/topo.js';

beforeAll(() => { buildPlot(); buildDEM(); Object.assign(S, DEFAULTS, { cota: 151, rampaPend: 12, rampaAmple: 3.2 }); });

describe('rampa costat Oest (C→A)', () => {
  it('eix ancorat al costat C→A, no al A→B', () => {
    const C = TOPO_BOUNDARY[TOPO_BOUNDARY.length - 1], A = TOPO_BOUNDARY[0];
    const { P0, u } = rampAxis();
    expect(Math.hypot(P0.x - C.x, P0.z - C.z)).toBeLessThan(4);   // arrenca vora C
    const L = Math.hypot(A.x - C.x, A.z - C.z);
    expect(u.x).toBeCloseTo((A.x - C.x) / L, 2);
    expect(u.z).toBeCloseTo((A.z - C.z) / L, 2);
  });
  it('cota inicial real ~148,7 (del terreny, no hardcode)', () => {
    expect(rampH0()).toBeGreaterThan(148.3);
    expect(rampH0()).toBeLessThan(149.3);
  });
  it('perfil al 12%: puja i satura a S.cota', () => {
    expect(rampProfile(10) - rampProfile(0)).toBeCloseTo(1.2, 2);
    expect(rampProfile(rampLandingS() + 5)).toBe(151);
  });
  it('rampHeightAt: dins de la franja retorna cota, fora null', () => {
    const { P0, u, n } = rampAxis();
    const dins = { x: P0.x + u.x * 5, z: P0.z + u.z * 5 };
    const fora = { x: P0.x + u.x * 5 + n.x * 6, z: P0.z + u.z * 5 + n.z * 6 };
    expect(rampHeightAt(dins.x, dins.z)).toBeCloseTo(rampProfile(5), 5);
    expect(rampHeightAt(fora.x, fora.z)).toBeNull();
  });
});
