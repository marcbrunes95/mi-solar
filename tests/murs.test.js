import { describe, it, expect, beforeAll } from 'vitest';
import { buildPlot } from '../src/parcela.js';
import { buildDEM } from '../src/terrain.js';
import { S, DEFAULTS } from '../src/state.js';
import { wallSpec, computeWallRuns } from '../src/proposta/murs.js';

describe('wallSpec (regla 2,5 m + banqueta)', () => {
  it('desnivell petit → 1 mur', () => {
    expect(wallSpec(1.8)).toEqual([{ h: 1.8, setback: 0 }]);
  });
  it('desnivell 3,8 → 2 murs de 1,9 amb banqueta', () => {
    expect(wallSpec(3.8)).toEqual([{ h: 1.9, setback: 0 }, { h: 1.9, setback: 1.6 }]);
  });
  it('mai cap mur > 2,5', () => {
    for (const d of [0.5, 2.5, 2.6, 4.0, 5.0]) {
      for (const w of wallSpec(d)) expect(w.h).toBeLessThanOrEqual(2.5);
    }
  });
});

describe('computeWallRuns (sobre el terreny real)', () => {
  beforeAll(() => { buildPlot(); buildDEM(); Object.assign(S, DEFAULTS, { cota: 151, rampaOn: true, rampaPend: 12, rampaAmple: 3.2 }); });
  it('hi ha murs (la trinxera de la rampa talla 1,2–3,8 m)', () => {
    const runs = computeWallRuns();
    expect(runs.length).toBeGreaterThan(0);
    for (const r of runs) for (const w of r.walls) expect(w.h).toBeLessThanOrEqual(2.5);
  });
});
