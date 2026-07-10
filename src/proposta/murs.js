// Murs de contenció de la proposta. Regla de Marc: cap mur > 2,5 m; si el
// desnivell ho supera → 2 murs esglaonats amb banqueta enjardinada.
import { S } from '../state.js';
import { baseHeightAt } from '../terrain.js';
import { rampAxis } from './rampa.js';
import { PLAT_POLY, inPlataforma } from './plataforma.js';
import { finalPrimerHeight } from './terreny.js';

export function wallSpec(drop, maxH = 2.5, bench = 1.6) {
  if (drop <= 0) return [];
  if (drop <= maxH) return [{ h: +drop.toFixed(2), setback: 0 }];
  const h = +(drop / 2).toFixed(2);          // el nostre màxim real és ~3,8 → h ≤ 1,9
  return [{ h, setback: 0 }, { h, setback: bench }];
}

// mostreja una polilínia [{x,z}] cada 1 m; on el natural (2 m enllà de la
// vora, cap al costat `outSign`) supera el final en > 0,4 m, emet tram de mur.
// nx/nz del tram apunten cap al costat ALT (on s'esglaona el 2n mur).
function sampleEdge(pts, outSign, runs) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1];
    const L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.01) continue;
    const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
    const nx = -uz * outSign, nz = ux * outSign;
    for (let s = 0; s < L; s += 1.0) {
      const x = a.x + ux * s, z = a.z + uz * s;
      const fin = finalPrimerHeight(x, z);
      const drop = baseHeightAt(x + nx * 2, z + nz * 2) - fin;
      if (drop > 0.4) runs.push({ x, z, ux, uz, nx, nz, len: Math.min(1.0, L - s), base: fin, walls: wallSpec(drop) });
    }
  }
}

export function computeWallRuns() {
  const runs = [];
  if (S.rampaOn) {
    const { P0, u, n, sMax } = rampAxis(), w = S.rampaAmple / 2;
    for (const side of [1, -1]) {
      const edge = [];
      for (let s = 0; s <= sMax; s += 1.0) edge.push({ x: P0.x + u.x * s + n.x * w * side, z: P0.z + u.z * s + n.z * w * side });
      // el perpendicular (-uz,ux) de la polilínia és −n → per anar cap a
      // fora de l'eix (costat alt) cal el signe INVERS del costat
      sampleEdge(edge, -side, runs);
    }
  }
  // polígon de plataforma: determinar dinàmicament quin perpendicular és "fora"
  const a = PLAT_POLY[0], b = PLAT_POLY[1];
  const L = Math.hypot(b.x - a.x, b.z - a.z);
  const mx = (a.x + b.x) / 2 - (b.z - a.z) / L * 0.5, mz = (a.z + b.z) / 2 + (b.x - a.x) / L * 0.5;
  const outSign = inPlataforma(mx, mz) ? -1 : 1;
  sampleEdge([...PLAT_POLY, PLAT_POLY[0]], outSign, runs);
  return runs;
}
