// Render Three.js de la proposta: llosa de la rampa (formigó) i murs de
// contenció (amb abancalament). La plataforma en si ja és el DEM estampat.
import * as THREE from 'three';
import { S } from '../state.js';
import { rampAxis, rampProfile } from './rampa.js';
import { computeWallRuns } from './murs.js';

let group = null;
export function buildProposta(scene) {
  if (group) { scene.remove(group); group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); group = null; }
  if (!S.rampaOn) return;
  group = new THREE.Group();
  // formigó clar ben contrastat amb el terreny, perquè els murs es llegeixin
  const wallM = new THREE.MeshStandardMaterial({ color: 0xded8cb, roughness: 0.82, side: THREE.DoubleSide });
  const capM = new THREE.MeshStandardMaterial({ color: 0xb9b2a4, roughness: 0.8, side: THREE.DoubleSide });

  // llosa de la rampa: tira de quads seguint el perfil, 5 cm sobre el DEM estampat
  const { P0, u, n, sMax } = rampAxis(), w = S.rampaAmple / 2;
  const pos = [];
  for (let s = 0; s < sMax; s += 1.0) {
    const s2 = Math.min(sMax, s + 1.0);
    const q = (si, ti) => [P0.x + u.x * si + n.x * ti, rampProfile(si) + 0.05, P0.z + u.z * si + n.z * ti];
    const a = q(s, -w), b = q(s, w), c = q(s2, w), d = q(s2, -w);
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const slab = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xb7b3ab, roughness: 0.94, side: THREE.DoubleSide }));
  slab.receiveShadow = true;
  slab.userData.kind = 'rampa';
  group.add(slab);

  // murs com a CINTES CONTÍNUES (no caixes per tram, que feien efecte
  // "merlets"): coronació seguint el nivell retingut i base seguint el
  // terreny, com un mur de contenció real. Els trams consecutius (mostres a
  // 1 m del mateix costat) s'encadenen; l'abancalament és una 2a cinta
  // retirada 1,6 m cap al costat alt.
  const runs = computeWallRuns();
  const chains = [];
  let cur = null;
  for (const r of runs) {
    const last = cur && cur[cur.length - 1];
    if (last && Math.hypot(r.x - last.x, r.z - last.z) <= 1.6 && (r.ux * last.ux + r.uz * last.uz) > 0.8) cur.push(r);
    else { cur = [r]; chains.push(cur); }
  }
  const addStrip = (pts, mat, shadows) => {
    if (pts.length < 2) return;
    const pos = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      pos.push(a.x0, a.y0, a.z0, b.x0, b.y0, b.z0, b.x1, b.y1, b.z1,
               a.x0, a.y0, a.z0, b.x1, b.y1, b.z1, a.x1, a.y1, a.z1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = shadows; m.receiveShadow = true;
    group.add(m);
  };
  for (const ch of chains) {
    // punts de la cadena: inici de cada tram + final de l'últim
    const P = ch.map(r => r);
    const lastR = ch[ch.length - 1];
    P.push({ ...lastR, x: lastR.x + lastR.ux * lastR.len, z: lastR.z + lastR.uz * lastR.len });
    for (const k of [0, 1]) {
      if (!P.some(r => r.walls.length > k)) continue;
      const face = [], cap = [];
      for (const r of P) {
        const off = k === 0 ? 0 : (r.walls[1] ? r.walls[1].setback : 1.6);
        const x = r.x + r.nx * off, z = r.z + r.nz * off;
        // la base s'enfonsa 35 cm al terra perquè no quedin escletxes amb el DEM
        const y0 = (k === 0 ? r.base : r.base + r.walls[0].h) - 0.35;
        const y1 = (k === 0 ? r.base : r.base + r.walls[0].h) + (r.walls[k] ? r.walls[k].h : 0);
        face.push({ x0: x, y0, z0: z, x1: x, y1: y1 + 0.02, z1: z });
        cap.push({ x0: x - r.nx * 0.2, y0: y1 + 0.02, z0: z - r.nz * 0.2, x1: x + r.nx * 0.2, y1: y1 + 0.02, z1: z + r.nz * 0.2 });
      }
      addStrip(face, wallM, true);
      addStrip(cap, capM, false);
    }
  }
  scene.add(group);
}
