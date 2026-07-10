// Estampat del terreny de la proposta al DEM: rampa > plataforma > natural,
// amb banda de transició. En estampar al DEM, computeVolumes() i el pincell
// d'esculpit segueixen funcionant sense cap canvi.
import { S, geo } from '../state.js';
import { baseHeightAt, resetDEM } from '../terrain.js';
import { rampAxis, rampProfile, rampHeightAt } from './rampa.js';
import { inPlataforma, PLAT_POLY, inFront, FRONT_POLY } from './plataforma.js';

// banda al peu dels murs: dins de ±WALL_BAND de la vora d'un polígon, el DEM
// pren el nivell BAIX. Així les "dents" de la graella (cel·la ~0,7 m) queden
// darrere del mur i la seva silueta es veu neta, com un mur de contenció real.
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

// cota FINAL de la proposta en un punt:
// rampa ?? plataforma (S.cota) ?? terrassa davant (S.cotaFront) ?? natural,
// amb la banda del peu de mur sempre al nivell baix (vegeu WALL_BAND)
export function finalPrimerHeight(x, z) {
  const r = S.rampaOn ? rampHeightAt(x, z) : null;
  if (r !== null) return r;
  const nat = baseHeightAt(x, z);
  // banda al peu dels murs de la trinxera de la rampa: fons de trinxera net
  if (S.rampaOn) {
    const { P0, u, n, sMax } = rampAxis();
    const dx = x - P0.x, dz = z - P0.z;
    const s = dx * u.x + dz * u.z, tt = Math.abs(dx * n.x + dz * n.z);
    if (s >= -0.6 && s <= sMax && tt <= S.rampaAmple / 2 + WALL_BAND)
      return Math.min(nat, rampProfile(Math.max(0, s)));
  }
  const dP = distToPoly(PLAT_POLY, x, z), dF = distToPoly(FRONT_POLY, x, z);
  if (inPlataforma(x, z)) return dP < WALL_BAND ? Math.min(nat, S.cota) : S.cota;
  if (inFront(x, z)) return dF < WALL_BAND ? Math.min(nat, S.cotaFront) : S.cotaFront;
  if (Math.min(dP, dF) < WALL_BAND) return Math.min(nat, dP <= dF ? S.cota : S.cotaFront);
  return nat;
}

export function applyPrimerTerrain() {
  resetDEM();
  const D = geo.DEM;
  for (let j = 0; j < D.nz; j++) for (let i = 0; i < D.nx; i++) {
    const x = D.x0 + i * D.dx, z = D.z0 + j * D.dz;
    D.h[j * D.nx + i] = finalPrimerHeight(x, z);
  }
}
