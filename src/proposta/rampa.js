// Rampa de cotxe pel costat «Oest» legal (MUR, segment C→A de TOPO_BOUNDARY).
// ATENCIÓ: C = ÚLTIM punt del polígon, A = punt 0. El costat A→B és l'altre
// (TANCA) i NO és el de la rampa (error ja comès una vegada — vegeu spec §3).
// El cantó C està a ~148,74 (punt topogràfic real al vèrtex).
import { S } from '../state.js';
import { TOPO_BOUNDARY } from '../topo.js';
import { baseHeightAt } from '../terrain.js';

export function rampAxis() {
  const A = TOPO_BOUNDARY[0], C = TOPO_BOUNDARY[TOPO_BOUNDARY.length - 1];
  const L = Math.hypot(A.x - C.x, A.z - C.z);
  const u = { x: (A.x - C.x) / L, z: (A.z - C.z) / L };
  let n = { x: -u.z, z: u.x };
  const mx = (A.x + C.x) / 2, mz = (A.z + C.z) / 2;            // normal cap a dins
  if (n.x * (0 - mx) + n.z * (0 - mz) < 0) n = { x: -n.x, z: -n.z };
  const inset = S.rampaAmple / 2 + 0.3;
  const P0 = { x: C.x + u.x * 0.5 + n.x * inset, z: C.z + u.z * 0.5 + n.z * inset };
  return { P0, u, n, sMax: 32 };
}

// cota d'inici = terreny REAL al peu de la rampa (mai hardcodejar)
export function rampH0() { const { P0 } = rampAxis(); return baseHeightAt(P0.x, P0.z); }
export function rampProfile(s) { return Math.min(S.cota, rampH0() + (S.rampaPend / 100) * s); }
export function rampLandingS() { return (S.cota - rampH0()) / (S.rampaPend / 100); }

// cota de la rampa si (x,z) cau dins la franja; null si és fora
export function rampHeightAt(x, z) {
  const { P0, u, n, sMax } = rampAxis();
  const dx = x - P0.x, dz = z - P0.z;
  const s = dx * u.x + dz * u.z, t = dx * n.x + dz * n.z;
  if (s < 0 || s > sMax || Math.abs(t) > S.rampaAmple / 2) return null;
  return rampProfile(s);
}
