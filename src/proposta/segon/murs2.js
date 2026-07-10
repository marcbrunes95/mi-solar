// Murs del «Segon dibuix»:
//  · PERIMETRALS UNIFICATS (petició de Marc): un sol mur continu i uniforme
//    per tram, SENSE esglaonar — el frontal puja del carrer (147–148,7) a la
//    plataforma 150 (1,2–3,3 m). Es deixa l'obertura de la porta d'accés.
//  · INTERIORS: regla ≤ 2,5 m amb abancalament (wallSpec), com sempre:
//    plataforma→jardí (3 m → 2×1,5) i vores de la terrassa de piscina.
import { geo } from '../../state.js';
import { baseHeightAt } from '../../terrain.js';
import { inPoly, inPlot } from '../../parcela.js';
import { wallSpec } from '../murs.js';
import { G1_POLY, G2_POLY, GARAGE, finalSegonHeight } from './zones.js';

const STEP = 0.5;

function sample(pts, outSign, runs, { unified, level }) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1];
    const L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.01) continue;
    const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
    const nx = -uz * outSign, nz = ux * outSign;
    for (let s = 0; s < L; s += STEP) {
      const x = a.x + ux * s, z = a.z + uz * s;
      if (unified && Math.hypot(x - GARAGE.c.x, z - GARAGE.c.z) < GARAGE.half + 0.4) continue;   // obertura del garatge
      // les vores interiors que cauen fora de parcel·la les cobreix el
      // perímetre unificat (si no, sortirien murs duplicats en paral·lel)
      if (!unified && !inPlot(x + nx * 2, z + nz * 2)) continue;
      const fin = finalSegonHeight(x - nx * 1.0, z - nz * 1.0);
      const out = unified ? baseHeightAt(x + nx * 1.5, z + nz * 1.5) : finalSegonHeight(x + nx * 2, z + nz * 2);
      // dedupe: cada polígon només emet mur on la vora és realment del SEU
      // nivell (les vores compartides entre terrasses les emet una sola)
      if (!unified && level !== undefined && Math.abs(fin - level) > 0.15) continue;
      const d = out - fin;
      if (Math.abs(d) <= 0.4) continue;
      const len = Math.min(STEP, L - s);
      const high = d > 0 ? { x: nx, z: nz } : { x: -nx, z: -nz };
      const walls = unified ? [{ h: +Math.abs(d).toFixed(2), setback: 0 }] : wallSpec(Math.abs(d));
      runs.push({ x, z, ux, uz, nx: high.x, nz: high.z, len, base: Math.min(fin, out), walls });
    }
  }
}

function outwardSign(poly, insideFn) {
  const a = poly[0], b = poly[1];
  const L = Math.hypot(b.x - a.x, b.z - a.z);
  const mx = (a.x + b.x) / 2 - (b.z - a.z) / L * 0.5, mz = (a.z + b.z) / 2 + (b.x - a.x) / L * 0.5;
  return insideFn(mx, mz) ? -1 : 1;
}

export function computeSegonWalls() {
  const runs = [];
  // perímetre de la parcel·la, retirat 0,4 m cap a dins (mur a tocar del límit)
  const pts = geo.PLOT.pts.map(p => {
    const L = Math.hypot(p.x, p.z) || 1;
    return { x: p.x - p.x / L * 0.4, z: p.z - p.z / L * 0.4 };
  });
  sample([...pts, pts[0]], outwardSign(pts, inPlot), runs, { unified: true });
  sample([...G1_POLY, G1_POLY[0]], outwardSign(G1_POLY, (x, z) => inPoly(G1_POLY, x, z)), runs, { unified: false, level: 151 });
  sample([...G2_POLY, G2_POLY[0]], outwardSign(G2_POLY, (x, z) => inPoly(G2_POLY, x, z)), runs, { unified: false, level: 152 });
  return runs;
}
