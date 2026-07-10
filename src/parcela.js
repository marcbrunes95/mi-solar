// Geometría de la parcela: carga el límite REAL medido en el topográfico
// (TOPO_BOUNDARY) y calcula la zona edificable (retranqueos).
import { PARCELA, S, geo } from './state.js';
import { TOPO_BOUNDARY } from './topo.js';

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
  S.padOn &&
  Math.abs(x - S.posX) <= (S.fW + 2 * S.margen) / 2 &&
  Math.abs(z - S.posZ) <= (S.fD + 2 * S.margen) / 2;

// ---- cargar el polígono real (ya centrado en su centroide, coords escena) ----
// TOPO_BOUNDARY viene ordenado [A(àpex/fons), B, …arc del carrer…, C], que es
// justo lo que esperan buildEnvelope (Nord = 0→1, Oest = n-1→0) y decor/overlays
// (carrer = streetFrom…streetTo).
export function buildPlot() {
  const pts = TOPO_BOUNDARY.map(p => ({ x: p.x, z: p.z }));
  const area = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j].x * p[i].z - p[i].x * p[j].z; return Math.abs(s) / 2; };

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
