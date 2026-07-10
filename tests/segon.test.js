import { describe, it, expect, beforeAll } from 'vitest';
import { buildPlot, buildEnvelope, inPoly, inPlot } from '../src/parcela.js';
import { buildDEM, heightAt } from '../src/terrain.js';
import { S, DEFAULTS, geo } from '../src/state.js';
import { GARDEN_POLY, POOL_POLY, GATE, gateH, applySegonTerrain, finalSegonHeight, PLAT2, POOL2 } from '../src/proposta/segon/zones.js';
import { computeSegonWalls } from '../src/proposta/segon/murs2.js';
import { segonOutlineScene, segonFootprints } from '../src/proposta/segon/casa2p.js';

beforeAll(() => {
  buildPlot(); buildDEM();
  Object.assign(S, DEFAULTS, { cota: 153, posX: -1, posZ: -3.5, casaRot: -12, sbCarrer: 10, sbNord: 5, sbOest: 5 });
});

describe('Segon dibuix · zones', () => {
  it('vèrtexs dels polígons dins la parcel·la', () => {
    for (const p of [...GARDEN_POLY, ...POOL_POLY]) expect(inPlot(p.x, p.z), JSON.stringify(p)).toBe(true);
  });
  it('nivells: plataforma 150, piscina 152, jardí 153, porta ~148,7', () => {
    applySegonTerrain();
    expect(heightAt(12, 6)).toBeCloseTo(PLAT2, 0);       // plataforma davant
    expect(heightAt(-7.5, 3)).toBeCloseTo(POOL2, 0);     // terrassa piscina
    expect(heightAt(-8, -11)).toBeCloseTo(153, 0);       // jardí posterior
    expect(gateH()).toBeGreaterThan(148.3);
    expect(gateH()).toBeLessThan(149.1);
    expect(finalSegonHeight(GATE.x, GATE.z)).toBeCloseTo(gateH(), 1);
  });
});

describe('Segon dibuix · murs', () => {
  it('mur frontal unificat present (fins ~3,3 m) i murs interiors ≤ 2,5', () => {
    const runs = computeSegonWalls();
    expect(runs.length).toBeGreaterThan(30);
    const unifiedMax = Math.max(...runs.filter(r => r.walls.length === 1).map(r => r.walls[0].h));
    expect(unifiedMax).toBeGreaterThan(2.6);             // el frontal supera 2,5 (decisió Marc)
    expect(unifiedMax).toBeLessThan(4.2);
    for (const r of runs.filter(r => r.walls.length === 2))
      for (const w of r.walls) expect(w.h).toBeLessThanOrEqual(2.5);   // interiors abancalats
  });
});

describe('Segon dibuix · normativa', () => {
  it('el volum 12,6×8,4 CAP dins la zona edificable (rot −12°)', () => {
    const env = buildEnvelope();
    expect(env.length).toBeGreaterThanOrEqual(3);
    for (const p of segonOutlineScene()) expect(inPoly(env, p.x, p.z), JSON.stringify(p)).toBe(true);
  });
  it('ocupació i sostre dins de norma', () => {
    const fp = segonFootprints();
    expect(fp.tancat).toBeLessThan(164.11);
    expect(fp.tancat * 2).toBeLessThan(246.17);
  });
});
