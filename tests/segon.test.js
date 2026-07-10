import { describe, it, expect, beforeAll } from 'vitest';
import { buildPlot, buildEnvelope, inPoly, inPlot } from '../src/parcela.js';
import { buildDEM, heightAt, baseHeightAt } from '../src/terrain.js';
import { S, DEFAULTS } from '../src/state.js';
import { G1_POLY, G2_POLY, GARAGE, STAIR, applySegonTerrain, PLAT2, G1, G2 } from '../src/proposta/segon/zones.js';
import { computeSegonWalls } from '../src/proposta/segon/murs2.js';
import { segonOutlineScene, segonFootprints } from '../src/proposta/segon/casa2p.js';

beforeAll(() => {
  buildPlot(); buildDEM();
  Object.assign(S, DEFAULTS, { cota: 150, posX: -1, posZ: -3.5, casaRot: -12, sbCarrer: 10, sbNord: 5, sbOest: 5 });
});

describe('Segon dibuix · zones', () => {
  it('vèrtexs dels polígons dins la parcel·la', () => {
    for (const p of [...G1_POLY, ...G2_POLY]) expect(inPlot(p.x, p.z), JSON.stringify(p)).toBe(true);
  });
  it('nivells: plataforma 150, jardins 151/152', () => {
    applySegonTerrain();
    expect(heightAt(12, 6)).toBeCloseTo(PLAT2, 0);      // plataforma davant
    expect(heightAt(1, -9.5)).toBeCloseTo(G1, 0);       // terrassa 151
    expect(heightAt(-8, -14)).toBeCloseTo(G2, 0);       // terrassa 152
  });
  it('garatge al tram baix del carrer: mur prou alt per encabir-lo', () => {
    const natGarage = baseHeightAt(GARAGE.c.x, GARAGE.c.z);
    expect(natGarage).toBeLessThan(147.2);              // carrer baix (~146,9)
    expect(PLAT2 - GARAGE.floor).toBeGreaterThanOrEqual(GARAGE.clear + 0.4);   // llum + llinda
  });
  it('escala exterior: 15 graons còmodes del carrer a la plataforma', () => {
    const rise = (PLAT2 - STAIR.h0) / 15;
    expect(rise).toBeGreaterThan(0.15);
    expect(rise).toBeLessThan(0.2);                     // petja/alçada raonables
  });
});

describe('Segon dibuix · murs', () => {
  it('mur frontal unificat present (fins ~3,3 m) i murs interiors ≤ 2,5', () => {
    const runs = computeSegonWalls();
    expect(runs.length).toBeGreaterThan(30);
    const unifiedMax = Math.max(...runs.filter(r => r.walls.length === 1).map(r => r.walls[0].h));
    expect(unifiedMax).toBeGreaterThan(2.6);            // el frontal supera 2,5 (decisió Marc)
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
  it("ocupació (amb porxo al 50%) i sostre d'1 planta dins de norma", () => {
    const fp = segonFootprints();
    expect(fp.tancat + fp.porxo * 0.5).toBeLessThan(164.11);
    expect(fp.tancat).toBeLessThan(246.17);
  });
});
