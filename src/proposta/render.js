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
  const wallM = new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: 0.9 });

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

  // murs: una caixa per tram (~1 m); el 2n mur de l'abancalament es retira
  // cap al costat alt (nx,nz) i arrenca sobre el primer
  for (const r of computeWallRuns()) {
    let y0 = r.base, off = 0;
    for (const wl of r.walls) {
      off += wl.setback;
      const bx = new THREE.Mesh(new THREE.BoxGeometry(r.len + 0.05, wl.h, 0.25), wallM);
      bx.position.set(
        r.x + r.ux * r.len / 2 + r.nx * off,
        y0 + wl.h / 2,
        r.z + r.uz * r.len / 2 + r.nz * off
      );
      bx.rotation.y = Math.atan2(-r.uz, r.ux);
      bx.castShadow = true; bx.receiveShadow = true;
      group.add(bx);
      y0 += wl.h;   // el mur superior arrenca on acaba l'inferior
    }
  }
  scene.add(group);
}
