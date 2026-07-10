// Render Three.js de la proposta: llosa de la rampa (formigó) i murs de
// contenció (amb abancalament). La plataforma en si ja és el DEM estampat.
import * as THREE from 'three';
import { S } from '../state.js';
import { rampAxis, rampProfile } from './rampa.js';
import { computeWallRuns } from './murs.js';

// textura procedural de formigó: gra + juntes horitzontals d'encofrat i
// forats de tirants, com els murs de contenció reals
let _concreteTex = null;
function concreteTexture() {
  if (_concreteTex) return _concreteTex;
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#cfc8ba'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    const v = 185 + Math.random() * 45 | 0;
    g.fillStyle = `rgba(${v},${v - 6},${v - 16},0.16)`;
    g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2.5, 1 + Math.random() * 2.5);
  }
  g.strokeStyle = 'rgba(96,90,80,0.45)'; g.lineWidth = 1.4;    // juntes horitzontals
  for (const y of [85, 170]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  g.strokeStyle = 'rgba(110,104,94,0.28)'; g.lineWidth = 1;    // junta vertical
  g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.stroke();
  g.fillStyle = 'rgba(90,84,75,0.5)';                          // forats de tirants
  for (const [px, py] of [[64, 42], [192, 42], [64, 128], [192, 128], [64, 213], [192, 213]]) {
    g.beginPath(); g.arc(px, py, 2.6, 0, Math.PI * 2); g.fill();
  }
  _concreteTex = new THREE.CanvasTexture(c);
  _concreteTex.wrapS = _concreteTex.wrapT = THREE.RepeatWrapping;
  return _concreteTex;
}

let group = null;
export function buildProposta(scene) {
  if (group) { scene.remove(group); group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); group = null; }
  if (!S.rampaOn) return;
  group = new THREE.Group();
  // formigó amb textura procedural (juntes d'encofrat + gra) perquè els murs
  // semblin de veritat; coronació de pedra una mica més fosca
  const wallM = new THREE.MeshStandardMaterial({ map: concreteTexture(), roughness: 0.88, side: THREE.DoubleSide });
  const capM = new THREE.MeshStandardMaterial({ color: 0xa8a196, roughness: 0.75, side: THREE.DoubleSide });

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

  // murs com a PRISMES CONTINUS (dues cares + coronació + extrems tancats):
  // coronació seguint el nivell retingut i base seguint el terreny, com un
  // mur de contenció real. Trams consecutius (mostres a 0,5 m) s'encadenen;
  // l'abancalament és un 2n prisma retirat 1,6 m cap al costat alt.
  const runs = computeWallRuns();
  const chains = [];
  let cur = null;
  for (const r of runs) {
    const last = cur && cur[cur.length - 1];
    if (last && Math.hypot(r.x - last.x, r.z - last.z) <= 1.2 && (r.ux * last.ux + r.uz * last.uz) > 0.8) cur.push(r);
    else { cur = [r]; chains.push(cur); }
  }
  // cinta de quads amb UVs (u = metres al llarg del mur, v = metres d'alçada)
  const addStrip = (pts, mat, shadows) => {
    if (pts.length < 2) return;
    const pos = [], uv = [], SC = 2.2;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      pos.push(a.x0, a.y0, a.z0, b.x0, b.y0, b.z0, b.x1, b.y1, b.z1,
               a.x0, a.y0, a.z0, b.x1, b.y1, b.z1, a.x1, a.y1, a.z1);
      uv.push(a.u / SC, a.y0 / SC, b.u / SC, b.y0 / SC, b.u / SC, b.y1 / SC,
              a.u / SC, a.y0 / SC, b.u / SC, b.y1 / SC, a.u / SC, a.y1 / SC);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.castShadow = shadows; m.receiveShadow = true;
    group.add(m);
  };
  const T = 0.35;   // gruix del mur
  for (const ch of chains) {
    // punts de la cadena: inici de cada tram + final de l'últim
    const P = ch.map(r => r);
    const lastR = ch[ch.length - 1];
    P.push({ ...lastR, x: lastR.x + lastR.ux * lastR.len, z: lastR.z + lastR.uz * lastR.len });
    for (const k of [0, 1]) {
      if (!P.some(r => r.walls.length > k)) continue;
      const faceA = [], faceB = [], cap = [];
      let u = 0, px = null, pz = null;
      for (const r of P) {
        const off = k === 0 ? 0 : (r.walls[1] ? r.walls[1].setback : 1.6);
        const x = r.x + r.nx * off, z = r.z + r.nz * off;
        if (px !== null) u += Math.hypot(x - px, z - pz);
        px = x; pz = z;
        // la base s'enfonsa 40 cm al terra perquè no quedin escletxes amb el DEM
        const yb = (k === 0 ? r.base : r.base + r.walls[0].h);
        const y0 = yb - 0.4;
        const y1 = yb + (r.walls[k] ? r.walls[k].h : 0);
        faceA.push({ x0: x, y0, z0: z, x1: x, y1, z1: z, u });                                   // cara vista
        faceB.push({ x0: x + r.nx * T, y0, z0: z + r.nz * T, x1: x + r.nx * T, y1, z1: z + r.nz * T, u }); // cara interior
        cap.push({ x0: x - r.nx * 0.05, y0: y1, z0: z - r.nz * 0.05, x1: x + r.nx * (T + 0.05), y1, z1: z + r.nz * (T + 0.05), u });
      }
      addStrip(faceA, wallM, true);
      addStrip(faceB, wallM, false);
      addStrip(cap, capM, false);
      // extrems tancats del prisma
      for (const end of [faceA[0] && [faceA[0], faceB[0]], faceA.length > 1 && [faceA[faceA.length - 1], faceB[faceB.length - 1]]]) {
        if (!end) continue;
        const [a, b] = end;
        addStrip([{ x0: a.x0, y0: a.y0, z0: a.z0, x1: a.x0, y1: a.y1, z1: a.z0, u: 0 },
                  { x0: b.x0, y0: b.y0, z0: b.z0, x1: b.x0, y1: b.y1, z1: b.z0, u: T }], wallM, false);
      }
    }
  }
  scene.add(group);
}
