import { describe, it, expect, beforeAll } from 'vitest';
import { buildPlot, inPlot } from '../src/parcela.js';
import { buildDEM, heightAt, baseHeightAt } from '../src/terrain.js';
import { S, DEFAULTS } from '../src/state.js';
import { PLAT_POLY, inPlataforma } from '../src/proposta/plataforma.js';
import { applyPrimerTerrain } from '../src/proposta/terreny.js';

beforeAll(() => { buildPlot(); buildDEM(); Object.assign(S, DEFAULTS, { cota: 151, rampaOn: true, rampaPend: 12, rampaAmple: 3.2 }); });

describe('plataforma 151', () => {
  it('tots els vèrtexs del polígon cauen dins la parcel·la', () => {
    for (const p of PLAT_POLY) expect(inPlot(p.x, p.z), `vèrtex ${JSON.stringify(p)}`).toBe(true);
  });
  it('el centre de la plataforma queda a 151 després d’estampar', () => {
    applyPrimerTerrain();
    expect(heightAt(2, -2)).toBeCloseTo(151, 1);
  });
  it('fora de plataforma i rampa el terreny queda natural', () => {
    applyPrimerTerrain();
    const x = -8, z = 14;              // jardí SE baix, fora del polígon
    expect(inPlataforma(x, z)).toBe(false);
    expect(Math.abs(heightAt(x, z) - baseHeightAt(x, z))).toBeLessThan(0.35);
  });
});
