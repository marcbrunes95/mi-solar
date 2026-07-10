// «Segon dibuix · Proposta Soterrani Unificat» — zonificació del terreny:
//   · PLATAFORMA UNIFICADA a 150 (tota la meitat davantera, fins al carrer,
//     retinguda per l'ÚNIC mur frontal massiu 147→150 que demana Marc)
//   · JARDÍ posterior a S.cota (153, nivell de la planta de vida)
//   · TERRASSA DE PISCINA a 152 (zona oest)
//   · RAMPA D'ACCÉS curta: porta vora el cantó C (carrer a ~148,7) → només
//     1,3 m de pujada fins a la plataforma (≈12 % en 11,7 m) — viable.
import { S } from '../../state.js';
import { inPoly, inPlot } from '../../parcela.js';
import { baseHeightAt, resetDEM } from '../../terrain.js';
import { geo } from '../../state.js';

export const PLAT2 = 150, POOL2 = 152;

// jardí posterior fins ARRAN dels límits del fons (si quedés franja a 150
// vora l'àpex sortirien murs perimetrals de 5 m — vegeu test)
export const GARDEN_POLY = [
  { x: -13.6, z: -4.5 }, { x: -15.4, z: -18.5 }, { x: -9.5, z: -16.5 },
  { x: 3.0, z: -12.3 }, { x: 10.8, z: -9.3 }, { x: 8.0, z: -6.5 }, { x: -4.0, z: -6.0 }
];
export const POOL_POLY = [
  { x: -12.0, z: -1.5 }, { x: -4.0, z: -1.0 }, { x: -3.5, z: 6.0 }, { x: -11.0, z: 7.5 }
];

// accés rodat: porta al front est (carrer ≈148,7) → plataforma 150
export const GATE = { x: 19.2, z: -3.4 };
const DRIVE_END = { x: 8.2, z: 0.8 };
const DL = Math.hypot(DRIVE_END.x - GATE.x, DRIVE_END.z - GATE.z);
export const DRIVE = {
  u: { x: (DRIVE_END.x - GATE.x) / DL, z: (DRIVE_END.z - GATE.z) / DL },
  len: DL, half: 1.9
};

export function gateH() { return baseHeightAt(GATE.x, GATE.z); }

export function driveHeightAt(x, z) {
  const dx = x - GATE.x, dz = z - GATE.z;
  const s = dx * DRIVE.u.x + dz * DRIVE.u.z;
  const t = Math.abs(dx * -DRIVE.u.z + dz * DRIVE.u.x);
  if (s < -0.8 || s > DRIVE.len || t > DRIVE.half) return null;
  const h0 = gateH();
  return h0 + (PLAT2 - h0) * Math.min(1, Math.max(0, s) / DRIVE.len);
}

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
  const dv = driveHeightAt(x, z);
  if (dv !== null) return dv;
  if (inPoly(GARDEN_POLY, x, z)) {
    return distToPoly(GARDEN_POLY, x, z) < WALL_BAND ? Math.min(nat, S.cota) : S.cota;
  }
  if (inPoly(POOL_POLY, x, z)) {
    return distToPoly(POOL_POLY, x, z) < WALL_BAND ? Math.min(nat, POOL2) : POOL2;
  }
  // falques residuals entre el jardí i el límit del fons: si el punt és alt i
  // toca el jardí, s'hi assimila (evita murs perimetrals falsos de >4 m)
  if (nat > 151.5 && distToPoly(GARDEN_POLY, x, z) < 1.4) return S.cota;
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
