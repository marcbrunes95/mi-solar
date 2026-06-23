// Terreno natural como MALLA DE ALTURAS EDITABLE (DEM):
//  · buildDEM() crea la rejilla y la siembra con las cotas leídas del plano
//  · heightAt() la lee por interpolación bilineal (única fuente de altura)
//  · sculptDEM()/resetDEM() permiten esculpir a mano (pincel) y deshacer
// Además: malla coloreada según desmonte (rojo) / terraplén (azul) bajo la explanada.
import * as THREE from 'three';
import { S, geo } from './state.js';
import { inPlot, inPad } from './parcela.js';

// ---------- DEM (rejilla de alturas) ----------
// Puntos de control leídos a mano de la FITXA URBANÍSTICA (curvas 146–154):
// el terreno SUBE hacia el fondo (esquina interior) y BAJA hacia la calle.
// Aproximación hasta cargar el DXF/topográfico real; el pincel permite afinar.
function seedPoints() {
  const p = geo.PLOT.pts, n = p.length;
  const A = p[0], B = p[1], C = p[n - 1];                 // A=fondo · B,C=esquinas de calle
  const mid = p[Math.floor((1 + (n - 1)) / 2)];           // centro del arco (calle)
  return [
    { x: A.x, z: A.z, h: 153.6 },
    { x: B.x, z: B.z, h: 147.6 },
    { x: C.x, z: C.z, h: 151.0 },
    { x: mid.x, z: mid.z, h: 147.2 },
    { x: 0, z: 0, h: 150.3 }
  ];
}

export function buildDEM() {
  const { BB } = geo, d = geo.SP;
  const nx = Math.max(2, Math.ceil((BB.maxx - BB.minx) / d) + 1);
  const nz = Math.max(2, Math.ceil((BB.maxz - BB.minz) / d) + 1);
  const h = new Float32Array(nx * nz), cps = seedPoints();
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const x = BB.minx + i * d, z = BB.minz + j * d;
      let num = 0, den = 0;
      for (const c of cps) { const w = 1 / ((x - c.x) ** 2 + (z - c.z) ** 2 + 0.5); num += w * c.h; den += w; }
      h[j * nx + i] = num / den;
    }
  }
  geo.DEM = { x0: BB.minx, z0: BB.minz, dx: d, dz: d, nx, nz, h, base: h.slice() };
}

function sample(arr, x, z) {
  const D = geo.DEM; if (!D) return 150;
  let fx = (x - D.x0) / D.dx, fz = (z - D.z0) / D.dz;
  fx = Math.max(0, Math.min(D.nx - 1.0001, fx)); fz = Math.max(0, Math.min(D.nz - 1.0001, fz));
  const i = Math.floor(fx), j = Math.floor(fz), tx = fx - i, tz = fz - j, nx = D.nx;
  const h00 = arr[j * nx + i], h10 = arr[j * nx + i + 1], h01 = arr[(j + 1) * nx + i], h11 = arr[(j + 1) * nx + i + 1];
  return (h00 * (1 - tx) + h10 * tx) * (1 - tz) + (h01 * (1 - tx) + h11 * tx) * tz;
}

// altura actual (esculpida) del terreno
export function heightAt(x, z) { const D = geo.DEM; return D ? sample(D.h, x, z) : 150; }
// altura ORIGINAL (terreno natural del plano), referencia del movimiento de tierras
export function baseHeightAt(x, z) { const D = geo.DEM; return D ? sample(D.base, x, z) : 150; }

// esculpir: sube/baja/aplana los nodos dentro del radio r (mundo) con caída suave
export function sculptDEM(wx, wz, r, delta, mode) {
  const D = geo.DEM; if (!D) return;
  const i0 = Math.max(0, Math.floor((wx - r - D.x0) / D.dx)), i1 = Math.min(D.nx - 1, Math.ceil((wx + r - D.x0) / D.dx));
  const j0 = Math.max(0, Math.floor((wz - r - D.z0) / D.dz)), j1 = Math.min(D.nz - 1, Math.ceil((wz + r - D.z0) / D.dz));
  let target = 0;
  if (mode === 'flat') {
    let s = 0, c = 0;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = D.x0 + i * D.dx, z = D.z0 + j * D.dz; if (Math.hypot(x - wx, z - wz) > r) continue; s += D.h[j * D.nx + i]; c++;
    }
    target = c ? s / c : 0;
  }
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const x = D.x0 + i * D.dx, z = D.z0 + j * D.dz, dd = Math.hypot(x - wx, z - wz); if (dd > r) continue;
    const w = Math.cos(Math.min(1, dd / r) * Math.PI) * 0.5 + 0.5, k = j * D.nx + i;
    if (mode === 'raise') D.h[k] += delta * w;
    else if (mode === 'lower') D.h[k] -= delta * w;
    else D.h[k] += (target - D.h[k]) * w * 0.5;
  }
}

export function resetDEM() { const D = geo.DEM; if (D) D.h.set(D.base); }

export function normalAt(x, z) {
  const e = 0.4;
  const hx = (heightAt(x + e, z) - heightAt(x - e, z)) / (2 * e);
  const hz = (heightAt(x, z + e) - heightAt(x, z - e)) / (2 * e);
  return new THREE.Vector3(-hx, 1, -hz).normalize();
}

const COL = {
  natLow: new THREE.Color('#5c7a42'), natHigh: new THREE.Color('#8aa75c'),
  earth: new THREE.Color('#8a6b45'),
  cutA: new THREE.Color('#e9c6bd'), cutB: new THREE.Color('#d23a20'),
  fillA: new THREE.Color('#c6d6e6'), fillB: new THREE.Color('#2a6fb4'),
  neutral: new THREE.Color('#c3c8cb')
};
const _c = new THREE.Color();
// ny = componente vertical de la normal (1 = llano, <1 = pendiente)
function terrColor(x, z, h, minH, maxH, maxAbs, ny) {
  if (inPad(x, z) && inPlot(x, z)) {
    const diff = h - S.cota;
    if (diff > 0.04) return _c.copy(COL.cutA).lerp(COL.cutB, Math.min(1, diff / maxAbs)).clone();
    if (diff < -0.04) return _c.copy(COL.fillA).lerp(COL.fillB, Math.min(1, -diff / maxAbs)).clone();
    return COL.neutral.clone();
  }
  // césped que se aclara con la altura; la pendiente fuerte asoma como tierra
  const grass = _c.copy(COL.natLow).lerp(COL.natHigh, (h - minH) / Math.max(0.001, maxH - minH));
  const steep = Math.min(1, Math.max(0, (1 - ny) / 0.45));
  return grass.lerp(COL.earth, steep * 0.7).clone();
}

let terrain = null;
export function buildTerrain(scene) {
  if (terrain) { scene.remove(terrain); terrain.geometry.dispose(); terrain.material.dispose(); }
  const { BB, SP } = geo;
  const cells = []; let minH = 1e9, maxH = -1e9, maxAbs = 0.3;
  for (let x = BB.minx; x < BB.maxx - 1e-6; x += SP) {
    for (let z = BB.minz; z < BB.maxz - 1e-6; z += SP) {
      const cxm = x + SP / 2, czm = z + SP / 2;
      if (!inPlot(cxm, czm)) continue;
      const corners = [[x, z], [x + SP, z], [x + SP, z + SP], [x, z + SP]].map(p => {
        const h = heightAt(p[0], p[1]); minH = Math.min(minH, h); maxH = Math.max(maxH, h);
        if (inPad(p[0], p[1]) && inPlot(p[0], p[1])) maxAbs = Math.max(maxAbs, Math.abs(h - S.cota));
        return { x: p[0], z: p[1], h };
      });
      cells.push(corners);
    }
  }
  const pos = [], nor = [], col = [];
  const tri = v => { const n = normalAt(v.x, v.z); const c = terrColor(v.x, v.z, v.h, minH, maxH, maxAbs, n.y); pos.push(v.x, v.h, v.z); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b); };
  cells.forEach(c => { tri(c[0]); tri(c[1]); tri(c[2]); tri(c[0]); tri(c[2]); tri(c[3]); });

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  terrain = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.96, metalness: 0, side: THREE.DoubleSide }));
  terrain.receiveShadow = true; terrain.castShadow = true;
  terrain.userData.kind = 'terreno';
  scene.add(terrain);
}

export function getTerrain() { return terrain; }
