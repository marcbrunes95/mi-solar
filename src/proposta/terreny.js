// Estampat del terreny de la proposta al DEM: rampa > plataforma > natural,
// amb banda de transició. En estampar al DEM, computeVolumes() i el pincell
// d'esculpit segueixen funcionant sense cap canvi.
import { S, geo } from '../state.js';
import { baseHeightAt, resetDEM } from '../terrain.js';
import { rampHeightAt } from './rampa.js';
import { inPlataforma, PLAT_POLY } from './plataforma.js';

const BLEND = 2.0;   // m de transició plataforma→natural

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

// cota FINAL de la proposta en un punt: rampa ?? plataforma ?? transició ?? natural
export function finalPrimerHeight(x, z) {
  const r = S.rampaOn ? rampHeightAt(x, z) : null;
  if (r !== null) return r;
  const nat = baseHeightAt(x, z);
  if (inPlataforma(x, z)) return S.cota;
  const d = distToPoly(PLAT_POLY, x, z);
  if (d < BLEND) return S.cota + (nat - S.cota) * (d / BLEND);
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
