// «Segon dibuix · Proposta Soterrani Unificat» (revisió 2026-07-11, segons
// la imatge de referència de Marc):
//   · PLATAFORMA UNIFICADA a 150 fins al carrer, amb l'ÚNIC mur frontal
//     massiu 147→150 — el GARATGE s'hi encasta i obre DIRECTAMENT al carrer
//     (cota ~146,9), sense cap rampa interior
//   · CASA D'UNA PLANTA a 150 (dins la zona edificable) + piscina a 150 (O)
//   · JARDÍ POSTERIOR ATERRASSAT: 151 (rere la casa) i 152 (fons), amb la
//     part alta natural (fins a 155) continguda per murs ≤ 2,5 abancalats
//   · ESCALA EXTERIOR pel mur (carrer → 150) vora el garatge
import { inPoly, inPlot } from '../../parcela.js';
import { baseHeightAt, resetDEM } from '../../terrain.js';
import { geo } from '../../state.js';

export const PLAT2 = 150, G1 = 151, G2 = 152;

// terrassa 151, immediatament darrere la casa (la vora frontal coincideix amb
// la de G2 perquè no quedin franges de 152 tocant la casa ni murs duplicats)
export const G1_POLY = [
  { x: -4.0, z: -7.5 }, { x: 8.0, z: -6.8 }, { x: 10.8, z: -9.3 },
  { x: 6.0, z: -11.5 }, { x: -6.0, z: -11.8 }
];
// terrassa 152, fins arran dels límits del fons (l'àpex natural queda contingut)
export const G2_POLY = [
  { x: -11.5, z: -8.0 }, { x: -15.4, z: -18.5 }, { x: -9.5, z: -16.5 },
  { x: 3.0, z: -12.3 }, { x: 10.8, z: -9.3 }, { x: 8.0, z: -6.8 }, { x: -4.0, z: -7.5 }
];

// GARATGE encastat al mur frontal (tram més baix del carrer, ~146,7–147,0)
export const GARAGE = (() => {
  const a = { x: -7.1, z: 17.8 }, b = { x: -1.0, z: 16.4 };   // punts 4→6 del carrer
  const L = Math.hypot(b.x - a.x, b.z - a.z);
  const u = { x: (b.x - a.x) / L, z: (b.z - a.z) / L };
  let n = { x: -u.z, z: u.x };                                 // normal cap a DINS
  if (n.x * -(a.x + b.x) / 2 + n.z * -(a.z + b.z) / 2 < 0) n = { x: -n.x, z: -n.z };
  return { c: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }, u, n, half: 3.0, floor: 146.9, clear: 2.6, depth: 6.0 };
})();

// ESCALA EXTERIOR pel mur, a l'est del garatge (carrer → 150)
export const STAIR = (() => {
  const a = { x: 2.3, z: 15.0 }, b = { x: 5.5, z: 13.3 };      // punts 7→9
  const L = Math.hypot(b.x - a.x, b.z - a.z);
  const u = { x: (b.x - a.x) / L, z: (b.z - a.z) / L };
  let n = { x: -u.z, z: u.x };
  if (n.x * -a.x + n.z * -a.z < 0) n = { x: -n.x, z: -n.z };   // cap a dins
  return { p0: a, u, n, h0: baseH(a) };
  function baseH(p) { return 147.25; }                         // cota real ~147,28
})();

const WALL_BAND = 0.45;
function distToPoly(poly, x, z) {
  let best = 1e9;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j], b = poly[i];
    const ex = b.x - a.x, ez = b.z - a.z, L2 = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / L2));
    best = Math.min(best, Math.hypot(x - (a.x + t * ex), z - (a.z + t * ez)));
  }
  return best;
}

export function finalSegonHeight(x, z) {
  const nat = baseHeightAt(x, z);
  if (!inPlot(x, z)) return nat;
  if (inPoly(G1_POLY, x, z)) {
    return distToPoly(G1_POLY, x, z) < WALL_BAND ? Math.min(nat, G1) : G1;
  }
  if (inPoly(G2_POLY, x, z)) {
    return distToPoly(G2_POLY, x, z) < WALL_BAND ? Math.min(nat, G2) : G2;
  }
  // falques residuals entre el jardí alt i el límit del fons: s'hi assimilen
  if (nat > 151.5 && distToPoly(G2_POLY, x, z) < 1.4) return G2;
  return PLAT2;   // plataforma unificada fins al mur frontal
}

export function applySegonTerrain() {
  resetDEM();
  const D = geo.DEM;
  for (let j = 0; j < D.nz; j++) for (let i = 0; i < D.nx; i++) {
    const x = D.x0 + i * D.dx, z = D.z0 + j * D.dz;
    D.h[j * D.nx + i] = finalSegonHeight(x, z);
  }
}
