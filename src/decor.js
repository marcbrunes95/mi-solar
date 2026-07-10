// Decoración del terreno: contorno de la parcela, zona edificable (retranqueos),
// la calle (lado curvo) y la flecha del Norte.
import * as THREE from 'three';
import { S, geo } from './state.js';
import { heightAt } from './terrain.js';
import { buildEnvelope, inPlot, inPad } from './parcela.js';
import { makeLabel } from './scene.js';

let decor = null, streetLabel = null, northArrow = null;
const card = {};   // etiquetas N/S/E/O persistentes

export function initDecor(scene) {
  decor = new THREE.Group();
  scene.add(decor);
}

function clearGroup(g) {
  while (g.children.length) {
    const o = g.children.pop();
    if (o.geometry) o.geometry.dispose();
    if (o.material && o.material.dispose) o.material.dispose();
    g.remove(o);
  }
}

export function buildDecor(scene) {
  clearGroup(decor);

  // contorno de la parcela
  const op = geo.PLOT.pts.map(p => new THREE.Vector3(p.x, heightAt(p.x, p.z) + 0.08, p.z));
  op.push(op[0].clone());
  decor.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(op), new THREE.LineBasicMaterial({ color: 0x9fb0bd })));

  // zona edificable (línea discontinua ámbar)
  const env = buildEnvelope();
  if (env.length >= 3) {
    const ep = env.map(p => new THREE.Vector3(p.x, heightAt(p.x, p.z) + 0.12, p.z));
    ep.push(ep[0].clone());
    const eline = new THREE.Line(new THREE.BufferGeometry().setFromPoints(ep), new THREE.LineDashedMaterial({ color: 0xE8A33D, dashSize: 0.9, gapSize: 0.55 }));
    eline.computeLineDistances();
    decor.add(eline);
  }

  // calle (asfalto ancho + bordillo + línea central discontinua, a cotas REALES)
  const inner = [], outer = [], mid = [], rw = 4.6;
  for (let i = geo.PLOT.streetFrom; i <= geo.PLOT.streetTo; i++) {
    const p = geo.PLOT.pts[i]; const L = Math.hypot(p.x, p.z) || 1; const ox = p.x / L, oz = p.z / L;
    const hIn = heightAt(p.x, p.z);
    inner.push(new THREE.Vector3(p.x, hIn + 0.03, p.z));
    const oxp = p.x + ox * rw, ozp = p.z + oz * rw;
    outer.push(new THREE.Vector3(oxp, heightAt(oxp, ozp) + 0.03, ozp));
    mid.push(new THREE.Vector3(p.x + ox * rw * 0.5, (hIn + heightAt(oxp, ozp)) / 2 + 0.1, p.z + oz * rw * 0.5));
  }
  const ribbon = (A, B, mat) => {
    const pos = [];
    for (let i = 0; i < A.length - 1; i++) {
      const a = A[i], b = A[i + 1], c = B[i + 1], d = B[i];
      pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; decor.add(m); return m;
  };
  ribbon(inner, outer, new THREE.MeshStandardMaterial({ color: 0x43474e, roughness: 0.98, side: THREE.DoubleSide }));
  // bordillo claro del lado de la parcela
  const curbTop = inner.map(p => new THREE.Vector3(p.x, p.y + 0.12, p.z));
  const curbOut = inner.map((p, i) => { const L = Math.hypot(p.x, p.z) || 1; return new THREE.Vector3(p.x + p.x / L * 0.3, p.y + 0.12, p.z + p.z / L * 0.3); });
  ribbon(curbTop, curbOut, new THREE.MeshStandardMaterial({ color: 0xb9b3a6, roughness: 0.85, side: THREE.DoubleSide }));
  ribbon(inner, curbTop, new THREE.MeshStandardMaterial({ color: 0xa9a396, roughness: 0.85, side: THREE.DoubleSide }));
  // línea central discontinua
  const dash = new THREE.Line(new THREE.BufferGeometry().setFromPoints(mid), new THREE.LineDashedMaterial({ color: 0xd8dade, dashSize: 1.4, gapSize: 1.1 }));
  dash.computeLineDistances(); decor.add(dash);
  // cotas reales del carrer sobre el asfalto (relación de niveles con la casa)
  const fracs = [0.12, 0.5, 0.88];
  fracs.forEach(f => {
    const i = Math.round(f * (mid.length - 1)); const p = mid[i];
    const h = heightAt(inner[i].x, inner[i].z);
    const lb = makeLabel(`carrer · ${h.toFixed(1)} m`, 4.6);
    lb.position.set(p.x, p.y + 0.9, p.z); decor.add(lb);
  });

  // árboles perimetrales (como el croquis): fuera de la explanada
  if (S.showTrees !== 'off') buildTrees();

  // etiquetas (se crean una vez y se reposicionan)
  const midI = Math.floor((geo.PLOT.streetFrom + geo.PLOT.streetTo) / 2);
  const mp = geo.PLOT.pts[midI], mL = Math.hypot(mp.x, mp.z) || 1;
  if (!streetLabel) { streetLabel = makeLabel('Carrer del Pilar', 7.5); scene.add(streetLabel); }
  streetLabel.position.set(mp.x + mp.x / mL * 2.2, heightAt(mp.x, mp.z) + 1.6, mp.z + mp.z / mL * 2.2);

  if (!northArrow) {
    northArrow = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color: 0x33d6be, roughness: 0.6 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.4, 12), m); shaft.rotation.x = Math.PI / 2; shaft.position.z = -1.2;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.9, 16), m); tip.rotation.x = -Math.PI / 2; tip.position.z = -2.7;
    northArrow.add(shaft); northArrow.add(tip); scene.add(northArrow);
  }
  northArrow.position.set(0, heightAt(0, geo.BB.minz) + 0.2, geo.BB.minz - 1.5);

  // puntos cardinales en los cuatro bordes (N=−z, S=+z, E=+x, O=−x)
  const { BB } = geo, off = 4.5;
  const cpos = {
    N: [0, BB.minz - off], S: [0, BB.maxz + off],
    E: [BB.maxx + off, 0], O: [BB.minx - off, 0]
  };
  Object.keys(cpos).forEach(k => {
    if (!card[k]) { card[k] = makeLabel(k, 2.4); scene.add(card[k]); }
    const [px, pz] = cpos[k];
    card[k].position.set(px, heightAt(px, pz) + 1.7, pz);
  });
}

// posiciones estables (se calculan una vez a partir de la geometría)
let treeSpots = null;
function perimeterSpots() {
  const pts = geo.PLOT.pts, out = [], step = 3.6, inward = 1.8;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const seg = Math.hypot(b.x - a.x, b.z - a.z), nseg = Math.max(1, Math.round(seg / step));
    for (let k = 0; k < nseg; k++) {
      const t = (k + 0.5) / nseg, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      const d = Math.hypot(x, z) || 1;                 // hacia el centroide (origen)
      out.push({ x: x - x / d * inward, z: z - z / d * inward, s: 0.8 + 0.5 * ((i * 7 + k * 13) % 5) / 4 });
    }
  }
  return out;
}
function buildTrees() {
  if (!treeSpots) treeSpots = perimeterSpots();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2f, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4f7a3a, roughness: 0.95 });
  treeSpots.forEach(sp => {
    if (!inPlot(sp.x, sp.z) || inPad(sp.x, sp.z)) return;
    const y = heightAt(sp.x, sp.z), s = sp.s;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.16 * s, 1.1 * s, 6), trunkMat);
    trunk.position.set(sp.x, y + 0.55 * s, sp.z); trunk.castShadow = true; decor.add(trunk);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.95 * s, 8, 6), leafMat);
    crown.position.set(sp.x, y + 1.5 * s, sp.z); crown.castShadow = true; crown.scale.y = 1.2; decor.add(crown);
  });
}
