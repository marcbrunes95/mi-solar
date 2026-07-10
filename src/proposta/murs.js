// Murs de contenció de la proposta. Regla de Marc: cap mur > 2,5 m; si el
// desnivell ho supera → 2 murs esglaonats amb banqueta enjardinada.
// Contempla murs de DESMUNT (aguanten el terreny alt: trinxera de la rampa,
// fons de la plataforma) i de REBLERT (aguanten terra aportada: terrassa 149).
import { S } from '../state.js';
import { rampAxis, rampHeightAt } from './rampa.js';
import { PLAT_POLY, FRONT_POLY, inPlataforma, inFront } from './plataforma.js';
import { finalPrimerHeight } from './terreny.js';

export function wallSpec(drop, maxH = 2.5, bench = 1.6) {
  if (drop <= 0) return [];
  if (drop <= maxH) return [{ h: +drop.toFixed(2), setback: 0 }];
  const h = +(drop / 2).toFixed(2);          // el nostre màxim real és ~4 → h ≤ 2
  return [{ h, setback: 0 }, { h, setback: bench }];
}

// hi ha alguna superfície estampada (rampa/plataforma/terrassa) en aquest punt?
function stamped(x, z) {
  return (S.rampaOn && rampHeightAt(x, z) !== null) || inPlataforma(x, z) || inFront(x, z);
}

// mostreja una polilínia [{x,z}] cada 1 m comparant el nivell FINAL de dins i
// de fora (2 m enllà, cap al costat `outSign`):
//  · fora més alt (>0,4) → mur de desmunt, arrenca del nivell de dins
//  · fora més baix (>0,4) → mur de reblert, arrenca del nivell de fora — només
//    si el fora és terreny natural (si és una altra zona estampada, aquella
//    vora ja emet el seu mur i evitem duplicar-lo)
// nx/nz del tram apunten cap al costat ALT (on s'esglaona el 2n mur).
function sampleEdge(pts, outSign, runs) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1];
    const L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.01) continue;
    const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
    const nx = -uz * outSign, nz = ux * outSign;
    const STEP = 0.5;
    for (let s = 0; s < L; s += STEP) {
      const x = a.x + ux * s, z = a.z + uz * s;
      // el nivell de dins es llegeix 1 m endins (més enllà de la banda del
      // peu de mur, que és al nivell baix); el de fora, 2 m enfora
      const fin = finalPrimerHeight(x - nx * 1.0, z - nz * 1.0);
      const out = finalPrimerHeight(x + nx * 2, z + nz * 2);
      const d = out - fin;
      if (Math.abs(d) <= 0.4) continue;
      if (d < 0 && stamped(x + nx * 2, z + nz * 2)) continue;
      const len = Math.min(STEP, L - s);
      const high = d > 0 ? { x: nx, z: nz } : { x: -nx, z: -nz };
      runs.push({ x, z, ux, uz, nx: high.x, nz: high.z, len, base: Math.min(fin, out), walls: wallSpec(Math.abs(d)) });
    }
  }
}

// determina el signe del perpendicular que apunta cap a FORA d'un polígon
function outwardSign(poly, insideFn) {
  const a = poly[0], b = poly[1];
  const L = Math.hypot(b.x - a.x, b.z - a.z);
  const mx = (a.x + b.x) / 2 - (b.z - a.z) / L * 0.5, mz = (a.z + b.z) / 2 + (b.x - a.x) / L * 0.5;
  return insideFn(mx, mz) ? -1 : 1;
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
  sampleEdge([...PLAT_POLY, PLAT_POLY[0]], outwardSign(PLAT_POLY, inPlataforma), runs);
  sampleEdge([...FRONT_POLY, FRONT_POLY[0]], outwardSign(FRONT_POLY, inFront), runs);
  return runs;
}
