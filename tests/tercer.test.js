import { describe, it, expect, beforeAll } from 'vitest';
import { buildPlot } from '../src/parcela.js';
import { S, DEFAULTS, NORM } from '../src/state.js';
import { ROOMS3_PB, ROOMS3_P1, VOLADIS, tercerFootprints, tercerOutlineScene } from '../src/proposta/tercer/casa3.js';

beforeAll(() => {
  buildPlot();
  Object.assign(S, DEFAULTS, { cota: 153, posX: -2, posZ: -4.75, casaRot: -18.2 });
});

describe('Tercer dibuix · programa', () => {
  it('PB tancat ≈ 190,5 m² (envolvent + garatge 30 + traster 8)', () => {
    const fp = tercerFootprints();
    expect(fp.tancat).toBeGreaterThan(189.5);
    expect(fp.tancat).toBeLessThan(191.5);
  });
  it('P1: estudi + bany 3 entre 17 i 20 m²; franja total ~24,6', () => {
    const a = id => { const r = ROOMS3_P1.find(q => q.id === id); return (r.x1 - r.x0) * (r.z1 - r.z0); };
    expect(a('estudi') + a('bany-3')).toBeGreaterThan(17);
    expect(a('estudi') + a('bany-3')).toBeLessThan(20);
    expect(tercerFootprints().p1).toBeCloseTo(24.6, 0);
  });
  it('sostre DINS de norma i ocupació FORA (decisió explícita de Marc)', () => {
    const fp = tercerFootprints();
    expect(fp.tancat + fp.p1).toBeLessThan(NORM.edifMax);               // ~215 ≤ 246,17
    expect(fp.tancat + fp.voladis * 0.5).toBeGreaterThan(NORM.ocupMax); // ~214 > 164,11
  });
  it('escala de PB i arribada de P1 coincideixen en planta', () => {
    const pb = ROOMS3_PB.find(r => r.id === 'escala');
    const p1 = ROOMS3_P1.find(r => r.id === 'escala-p1');
    for (const k of ['x0', 'z0', 'x1', 'z1']) expect(pb[k]).toBeCloseTo(p1[k], 5);
  });
});

describe('Tercer dibuix · geometria', () => {
  it('voladís: banda 18,6 × 2,5 arran de la façana sud (z=4,10)', () => {
    expect(VOLADIS.z0).toBeCloseTo(4.10, 5);
    expect(VOLADIS.z1 - VOLADIS.z0).toBeCloseTo(2.5, 5);
    expect(VOLADIS.x1 - VOLADIS.x0).toBeCloseTo(18.6, 5);
  });
  it('contorn en L: 8 vèrtexs; sense rotació el NW del garatge és (−9,3, −9,1)', () => {
    const rot = S.casaRot, px = S.posX, pz = S.posZ;
    Object.assign(S, { casaRot: 0, posX: 0, posZ: 0 });
    const o = tercerOutlineScene();
    expect(o.length).toBe(8);
    expect(o[0].x).toBeCloseTo(-9.3, 5);
    expect(o[0].z).toBeCloseTo(-9.1, 5);
    Object.assign(S, { casaRot: rot, posX: px, posZ: pz });
    const r = tercerOutlineScene();
    expect(r[0].x).not.toBeCloseTo(-9.3, 1);   // la rotació s'aplica
  });
});
