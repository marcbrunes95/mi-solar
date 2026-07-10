// Render del «Segon dibuix · Proposta Soterrani Unificat»: mur frontal
// unificat + murs interiors, accés rodat curt amb porta, cotxe blanc,
// vegetació (falgueres + palmeres), tarima i gandules de la piscina, i
// etiquetes mínimes (només cotes clau).
import * as THREE from 'three';
import { S } from '../../state.js';
import { makeLabel } from '../../scene.js';
import { currentVersion } from '../../versions.js';
import { concreteTexture, buildWallPrisms } from '../render.js';
import { computeSegonWalls } from './murs2.js';
import { GATE, DRIVE, PLAT2, POOL2, gateH } from './zones.js';

let group = null;
export function clearSegon(scene) {
  if (!group) return;
  scene.remove(group);
  group.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) { if (o.material.map && !o.material.map.__shared) o.material.map.dispose(); o.material.dispose(); }
  });
  group = null;
}

export function buildSegon(scene) {
  clearSegon(scene);
  if (currentVersion() !== 'segon') return;
  group = new THREE.Group();
  const tex = concreteTexture(); tex.__shared = true;
  const wallM = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.88, side: THREE.DoubleSide });
  const capM = new THREE.MeshStandardMaterial({ color: 0xa8a196, roughness: 0.75, side: THREE.DoubleSide });
  const box = (w, h, d, x, y, z, m, ry = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = ry; b.castShadow = b.receiveShadow = true; group.add(b); return b; };

  // ---- murs: frontal unificat (147→150) + interiors abancalats ----
  buildWallPrisms(group, computeSegonWalls(), wallM, capM);

  // ---- accés rodat: paviment de la rampa curta + pilars de la porta ----
  const pavM = new THREE.MeshStandardMaterial({ color: 0x8d8880, roughness: 0.96, side: THREE.DoubleSide });
  const h0 = gateH();
  const prof = s => h0 + (PLAT2 - h0) * Math.min(1, Math.max(0, s) / DRIVE.len);
  const n = { x: -DRIVE.u.z, z: DRIVE.u.x };
  const pos = [];
  for (let s = -1.0; s < DRIVE.len + 3.5; s += 0.8) {
    const s2 = s + 0.8;
    const q = (si, ti) => [GATE.x + DRIVE.u.x * si + n.x * ti, prof(si) + 0.05, GATE.z + DRIVE.u.z * si + n.z * ti];
    const a = q(s, -DRIVE.half), b = q(s, DRIVE.half), c = q(s2, DRIVE.half), d = q(s2, -DRIVE.half);
    pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  pg.computeVertexNormals();
  const pav = new THREE.Mesh(pg, pavM); pav.receiveShadow = true; group.add(pav);
  const pilM = new THREE.MeshStandardMaterial({ color: 0xf0ede6, roughness: 0.85 });
  for (const side of [-1, 1]) box(0.45, 1.9, 0.45, GATE.x + n.x * side * (DRIVE.half + 0.35), h0 + 0.95, GATE.z + n.z * side * (DRIVE.half + 0.35), pilM);
  // fites de llum al llarg de l'accés
  const boll = new THREE.MeshStandardMaterial({ color: 0xd9d5cc, roughness: 0.5, emissive: 0x554d35, emissiveIntensity: 0.5 });
  for (let s = 2.5; s < DRIVE.len; s += 3.2) box(0.12, 0.55, 0.12, GATE.x + DRIVE.u.x * s + n.x * (DRIVE.half + 0.5), prof(s) + 0.3, GATE.z + DRIVE.u.z * s + n.z * (DRIVE.half + 0.5), boll);

  // ---- cotxe blanc (tipus SUV) entrant cap al garatge ----
  const carG = new THREE.Group();
  const carBody = new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.35, metalness: 0.15 });
  const carGlass = new THREE.MeshStandardMaterial({ color: 0x1d242b, roughness: 0.15, metalness: 0.3 });
  const wheelM = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.9 });
  const cb = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.95, 1.92), carBody); cb.position.y = 0.75; cb.castShadow = true; carG.add(cb);
  const cc = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.62, 1.78), carGlass); cc.position.set(-0.25, 1.5, 0); cc.castShadow = true; carG.add(cc);
  const ct = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.1, 1.84), carBody); ct.position.set(-0.25, 1.85, 0); carG.add(ct);
  for (const [wx, wz] of [[1.45, 0.85], [1.45, -0.85], [-1.45, 0.85], [-1.45, -0.85]]) {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 18), wheelM);
    wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.38, wz); carG.add(wh);
  }
  const carS = DRIVE.len - 1.5;
  carG.position.set(GATE.x + DRIVE.u.x * carS, prof(carS), GATE.z + DRIVE.u.z * carS);
  carG.rotation.y = Math.atan2(-DRIVE.u.z, DRIVE.u.x) + Math.PI;   // mirant al garatge
  group.add(carG);

  // ---- vegetació: falgueres a la base del soterrani i palmeres a la piscina ----
  const fernM = new THREE.MeshStandardMaterial({ color: 0x2f5d31, roughness: 0.95, side: THREE.DoubleSide });
  const fern = (x, z, y, sc = 1) => {
    for (let i = 0; i < 7; i++) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.16 * sc, 1.05 * sc), fernM);
      const a = (i / 7) * Math.PI * 2;
      p.position.set(x + Math.cos(a) * 0.22 * sc, y + 0.42 * sc, z + Math.sin(a) * 0.22 * sc);
      p.rotation.set(-0.55, a, 0.15);
      group.add(p);
    }
  };
  // falgueres al peu de la façana del soterrani i de l'escala (coords escena)
  const th = (S.casaRot || 0) * Math.PI / 180, cR = Math.cos(th), sR = Math.sin(th);
  const toScene = (lx, lz) => ({ x: S.posX + lx * cR + lz * sR, z: S.posZ - lx * sR + lz * cR });
  for (const lx of [-5.6, -0.2, 1.0, 4.8, 5.8]) {
    const p = toScene(lx, 4.2 + 1.1);
    fern(p.x, p.z, PLAT2, 1.15);
  }
  for (const lz of [2.2, 0.2, -1.6]) { const p = toScene(-6.3 - 2.4, lz); fern(p.x, p.z, PLAT2, 1.0); }
  // palmeres vora la piscina
  const trunkM = new THREE.MeshStandardMaterial({ color: 0x8a6b45, roughness: 0.95 });
  const frondM = new THREE.MeshStandardMaterial({ color: 0x3a7a3c, roughness: 0.9, side: THREE.DoubleSide });
  const palm = (x, z, y, h = 4.2) => {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, h, 8), trunkM);
    tr.position.set(x, y + h / 2, z); tr.castShadow = true; group.add(tr);
    for (let i = 0; i < 8; i++) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.34), frondM);
      const a = (i / 8) * Math.PI * 2;
      f.position.set(x + Math.cos(a) * 0.85, y + h + 0.1, z + Math.sin(a) * 0.85);
      f.rotation.set(0, -a, -0.5);
      f.castShadow = true; group.add(f);
    }
  };
  palm(-11.2, 0.2, POOL2, 4.4); palm(-3.6, 6.4, POOL2, 3.8); palm(-11.0, 6.6, POOL2, 4.8);

  // ---- tarima de fusta + gandules a la terrassa de la piscina (152) ----
  const deckM = new THREE.MeshStandardMaterial({ color: 0xb08d63, roughness: 0.85 });
  box(8.0, 0.06, 7.2, -7.5, POOL2 + 0.05, 3.0, deckM);
  const gandula = (x, z, ry) => {
    box(0.62, 0.09, 1.7, x, POOL2 + 0.28, z, deckM, ry);
    const back = box(0.62, 0.09, 0.7, x - Math.sin(ry) * 0.95, POOL2 + 0.48, z - Math.cos(ry) * 0.95, deckM, ry);
    back.rotation.x = -0.6;
    for (const [dx, dz] of [[-0.24, -0.7], [0.24, -0.7], [-0.24, 0.7], [0.24, 0.7]])
      box(0.06, 0.22, 0.06, x + dx * Math.cos(ry) - dz * Math.sin(ry), POOL2 + 0.13, z + dx * Math.sin(ry) + dz * Math.cos(ry), deckM);
  };
  gandula(-9.6, 5.9, 0.25); gandula(-8.5, 6.3, 0.25);

  // ---- etiquetes mínimes: només cotes clau ----
  const lab = (t, x, y, z, w) => { const l = makeLabel(t, w); l.position.set(x, y, z); group.add(l); };
  lab(`Plataforma · ${PLAT2.toFixed(1)} m`, 10, PLAT2 + 1.0, 6, 6);
  lab(`Habitatge · ${S.cota.toFixed(1)} m`, S.posX, S.cota + 4.2, S.posZ, 6);
  lab(`Piscina · ${POOL2.toFixed(1)} m`, -7.5, POOL2 + 1.0, 0.5, 5);

  scene.add(group);
}
