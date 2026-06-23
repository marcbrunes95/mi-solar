// Geometría de la parcela: reconstruye el triángulo con lado curvo a partir
// de los datos de la Nota Simple y calcula la zona edificable (retranqueos).
import { PARCELA, S, geo } from './state.js';

// ---- tests de inclusión ----
export function inPoly(poly, x, z) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    if (((poly[i].z > z) !== (poly[j].z > z)) &&
        (x < (poly[j].x - poly[i].x) * (z - poly[i].z) / (poly[j].z - poly[i].z) + poly[i].x)) c = !c;
  }
  return c;
}
export const inPlot = (x, z) => inPoly(geo.PLOT.pts, x, z);
export const inPad = (x, z) =>
  Math.abs(x - S.posX) <= (S.fW + 2 * S.margen) / 2 &&
  Math.abs(z - S.posZ) <= (S.fD + 2 * S.margen) / 2;

// ---- construir el polígono (centrado en su centroide) ----
export function buildPlot() {
  const th = PARCELA.thetaDeg * Math.PI / 180;
  const A = { x: 0, z: 0 };
  const B = { x: PARCELA.Lnorte, z: 0 };
  const C = { x: PARCELA.Loeste * Math.cos(th), z: PARCELA.Loeste * Math.sin(th) };

  // genera el polígono con el lado calle como arco de flecha "h"
  function poly(h) {
    const dx = C.x - B.x, dz = C.z - B.z, c = Math.hypot(dx, dz);
    let px = -dz / c, pz = dx / c;
    const Mx = (B.x + C.x) / 2, Mz = (B.z + C.z) / 2;
    if (px * (Mx - A.x) + pz * (Mz - A.z) < 0) { px = -px; pz = -pz; } // normal hacia fuera
    const pts = [{ x: A.x, z: A.z }, { x: B.x, z: B.z }];
    if (h > 0.01) {
      const R = h / 2 + c * c / (8 * h);
      const Ox = Mx - px * (R - h), Oz = Mz - pz * (R - h);
      const aB = Math.atan2(B.z - Oz, B.x - Ox), aC = Math.atan2(C.z - Oz, C.x - Ox);
      let d = aC - aB; while (d <= -Math.PI) d += 2 * Math.PI; while (d > Math.PI) d -= 2 * Math.PI;
      const mid = { x: Ox + R * Math.cos(aB + d / 2), z: Oz + R * Math.sin(aB + d / 2) };
      if (Math.hypot(mid.x - A.x, mid.z - A.z) < Math.hypot(Mx - A.x, Mz - A.z)) d = d > 0 ? d - 2 * Math.PI : d + 2 * Math.PI;
      const N = 26;
      for (let k = 1; k < N; k++) { const a = aB + d * (k / N); pts.push({ x: Ox + R * Math.cos(a), z: Oz + R * Math.sin(a) }); }
    }
    pts.push({ x: C.x, z: C.z });
    return pts;
  }

  const area = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j].x * p[i].z - p[i].x * p[j].z; return Math.abs(s) / 2; };

  // ajustar la flecha del arco para que el área dé 821 m²
  let lo = 0.3, hi = 22, pts;
  for (let it = 0; it < 42; it++) { const m = (lo + hi) / 2; (area(poly(m)) < PARCELA.area) ? (lo = m) : (hi = m); }
  pts = poly((lo + hi) / 2);

  // centrar en el centroide
  let cx = 0, cz = 0, a2 = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const cr = pts[j].x * pts[i].z - pts[i].x * pts[j].z; a2 += cr; cx += (pts[j].x + pts[i].x) * cr; cz += (pts[j].z + pts[i].z) * cr;
  }
  a2 /= 2; cx /= (6 * a2); cz /= (6 * a2);
  pts = pts.map(p => ({ x: p.x - cx, z: p.z - cz }));

  let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
  pts.forEach(p => { minx = Math.min(minx, p.x); maxx = Math.max(maxx, p.x); minz = Math.min(minz, p.z); maxz = Math.max(maxz, p.z); });

  geo.BB = { minx: minx - 1, maxx: maxx + 1, minz: minz - 1, maxz: maxz + 1 };
  geo.SP = Math.min(1.1, Math.max(0.6, Math.sqrt(PARCELA.area) / 40));
  geo.PLOT = { pts, streetFrom: 1, streetTo: pts.length - 1, area: area(pts) };
  return geo.PLOT;
}

// ---- zona edificable: recortar el polígono por cada lado según su retranqueo ----
function clipHalf(poly, q, n) {
  const out = [], N = poly.length;
  for (let i = 0; i < N; i++) {
    const a = poly[i], b = poly[(i + 1) % N];
    const da = (a.x - q.x) * n.x + (a.z - q.z) * n.z;
    const db = (b.x - q.x) * n.x + (b.z - q.z) * n.z;
    if (da >= 0) out.push(a);
    if ((da >= 0) !== (db >= 0)) { const t = da / (da - db); out.push({ x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z) }); }
  }
  return out;
}
export function buildEnvelope() {
  const pP = geo.PLOT.pts, n = pP.length;
  let poly = pP.map(p => ({ x: p.x, z: p.z }));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, p0 = pP[i], p1 = pP[j];
    let ex = p1.x - p0.x, ez = p1.z - p0.z; const L = Math.hypot(ex, ez) || 1; ex /= L; ez /= L;
    let nx = -ez, nz = ex; const mx = (p0.x + p1.x) / 2, mz = (p0.z + p1.z) / 2;
    if (nx * (-mx) + nz * (-mz) < 0) { nx = -nx; nz = -nz; }            // hacia el interior
    const d = (i === 0 && j === 1) ? S.sbNord : (i === n - 1 && j === 0) ? S.sbOest : S.sbCarrer;
    poly = clipHalf(poly, { x: p0.x + nx * d, z: p0.z + nz * d }, { x: nx, z: nz });
    if (poly.length < 3) return [];
  }
  geo.ENV = poly;
  return poly;
}
