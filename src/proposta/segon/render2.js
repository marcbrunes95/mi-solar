// Render del «Segon dibuix · Proposta Soterrani Unificat» (rev. imatge Marc):
// garatge ENCASTAT al mur frontal obrint al carrer, escala exterior pel mur
// fins a la plataforma 150, jardí aterrassat 151/152 amb arbres i graons,
// piscina amb tarima a 150, cotxe blanc al carrer, i etiquetes mínimes.
import * as THREE from 'three';
import { S } from '../../state.js';
import { makeLabel } from '../../scene.js';
import { currentVersion } from '../../versions.js';
import { concreteTexture, buildWallPrisms } from '../render.js';
import { computeSegonWalls } from './murs2.js';
import { GARAGE, STAIR, PLAT2, G1, G2, G2_POLY } from './zones.js';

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
  const white = new THREE.MeshStandardMaterial({ color: 0xf0ede6, roughness: 0.85 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.6 });
  const conc = new THREE.MeshStandardMaterial({ color: 0xcfc9bd, roughness: 0.9 });
  const box = (w, h, d, x, y, z, m, ry = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = ry; b.castShadow = b.receiveShadow = true; group.add(b); return b; };

  // ---- murs: frontal unificat (amb l'obertura del garatge) + terrasses ----
  buildWallPrisms(group, computeSegonWalls(), wallM, capM);

  // ---- GARATGE encastat al mur, obrint directament al carrer ----
  {
    const { c, u, n, half, floor, clear, depth } = GARAGE;
    const o = { x: -n.x, z: -n.z };                    // cap al carrer
    const ry = Math.atan2(-u.z, u.x);
    const cx = c.x + n.x * depth / 2, cz = c.z + n.z * depth / 2;
    // caixa interior (parets, terra i sostre) endinsada sota la plataforma
    box(half * 2, 0.15, depth, cx, floor + 0.07, cz, conc, ry);
    box(half * 2 + 0.5, 0.3, depth + 0.4, cx, floor + clear + 0.35, cz, conc, ry);
    for (const side of [-1, 1]) box(0.25, clear + 0.3, depth, c.x + u.x * side * half + n.x * depth / 2, floor + (clear + 0.3) / 2, c.z + u.z * side * half + n.z * depth / 2, conc, ry);
    box(half * 2, clear, 0.2, c.x + n.x * depth, floor + clear / 2, c.z + n.z * depth, dark, ry);   // fons fosc
    // frontal blanc amb l'obertura: llinda + brancals + porta lateral d'accés
    box(half * 2 + 1.6, 0.75, 0.35, c.x + o.x * 0.1, PLAT2 - 0.37, c.z + o.z * 0.1, white, ry);     // llinda fins a coronació
    for (const side of [-1, 1]) box(0.45, clear + 0.4, 0.35, c.x + u.x * side * (half + 0.55), floor + (clear + 0.4) / 2, c.z + u.z * side * (half + 0.55), white, ry);
    box(1.0, 2.15, 0.12, c.x + u.x * (half + 1.35), floor + 1.07, c.z + u.z * (half + 1.35), dark, ry);  // porta d'entrada
    // porta de garatge seccional mig oberta (lames)
    for (let i = 0; i < 3; i++) box(half * 2 - 0.5, 0.22, 0.06, c.x - o.x * 0.05, floor + clear - 0.18 - i * 0.26, c.z - o.z * 0.05, white, ry);
  }

  // ---- COTXE blanc al carrer, entrant al garatge ----
  {
    const o = { x: -GARAGE.n.x, z: -GARAGE.n.z };
    const carG = new THREE.Group();
    const body = new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.35, metalness: 0.15 });
    const glassM = new THREE.MeshStandardMaterial({ color: 0x1d242b, roughness: 0.15, metalness: 0.3 });
    const wheelM = new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: 0.9 });
    const cb = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.95, 1.92), body); cb.position.y = 0.75; cb.castShadow = true; carG.add(cb);
    const cc = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.62, 1.78), glassM); cc.position.set(-0.25, 1.5, 0); cc.castShadow = true; carG.add(cc);
    const ct = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.1, 1.84), body); ct.position.set(-0.25, 1.85, 0); carG.add(ct);
    for (const [wx, wz] of [[1.45, 0.85], [1.45, -0.85], [-1.45, 0.85], [-1.45, -0.85]]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 18), wheelM);
      wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.38, wz); carG.add(wh);
    }
    carG.position.set(GARAGE.c.x + o.x * 3.3, GARAGE.floor - 0.05, GARAGE.c.z + o.z * 3.3);
    carG.rotation.y = Math.atan2(-GARAGE.n.z, GARAGE.n.x);   // morro cap al garatge
    group.add(carG);
  }

  // ---- ESCALA EXTERIOR pel mur: carrer (147,25) → plataforma (150) ----
  {
    const { p0, u, n, h0 } = STAIR;
    const o = { x: -n.x, z: -n.z };                     // costat carrer
    const steps = 15, rise = (PLAT2 - h0) / steps, run = 0.28;
    const ry = Math.atan2(-u.z, u.x);
    for (let i = 0; i < steps; i++) {
      box(run + 0.05, rise, 1.1,
        p0.x + u.x * (i * run + run / 2) + o.x * 0.75,
        h0 + rise * i + rise / 2,
        p0.z + u.z * (i * run + run / 2) + o.z * 0.75, conc, ry);
    }
    // muret-barana exterior de l'escala (seguint el pendent, per trams)
    for (let i = 0; i < steps; i += 3) {
      box(run * 3 + 0.1, 0.9, 0.12,
        p0.x + u.x * (i * run + run * 1.5) + o.x * 1.35,
        h0 + rise * (i + 1.5) + 0.45,
        p0.z + u.z * (i * run + run * 1.5) + o.z * 1.35, conc, ry);
    }
    // replà d'arribada
    box(1.3, 0.16, 1.2, p0.x + u.x * (steps * run + 0.6) + o.x * 0.75, PLAT2 + 0.05, p0.z + u.z * (steps * run + 0.6) + o.z * 0.75, conc, ry);
  }

  // ---- graons de jardí a l'est: 150 → 151 → 152 ----
  {
    const u = { x: -0.41, z: -0.91 }, ry = Math.atan2(u.x, u.z) + Math.PI;
    let x = 10.3, z = -5.6, y = PLAT2;
    for (const target of [G1, G2]) {
      const steps = 6, rise = (target - y) / steps, run = 0.32;
      for (let i = 0; i < steps; i++) {
        box(1.4, rise, run + 0.05, x + u.x * (i * run), y + rise * i + rise / 2, z + u.z * (i * run), conc, ry);
      }
      x += u.x * (steps * run + 0.9); z += u.z * (steps * run + 0.9); y = target;
    }
  }

  // ---- vegetació ----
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
  // falgueres al carrer, flanquejant el garatge i el peu de l'escala
  {
    const { c, u } = GARAGE, o = { x: -GARAGE.n.x, z: -GARAGE.n.z };
    for (const s of [-(GARAGE.half + 1.5), GARAGE.half + 2.6]) fern(c.x + u.x * s + o.x * 1.0, c.z + u.z * s + o.z * 1.0, GARAGE.floor - 0.1, 1.3);
    fern(STAIR.p0.x - STAIR.u.x * 1.2 - STAIR.n.x * 1.0, STAIR.p0.z - STAIR.u.z * 1.2 - STAIR.n.z * 1.0, STAIR.h0 - 0.2, 1.2);
  }
  // palmeres vora la piscina (plataforma 150, oest)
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
  palm(-12.2, 0.5, PLAT2, 4.6); palm(-5.6, 6.2, PLAT2, 3.8); palm(-11.6, 5.8, PLAT2, 5.0);
  // arbres a les terrasses del jardí (151/152)
  const leafM = new THREE.MeshStandardMaterial({ color: 0x4f7a3a, roughness: 0.95 });
  const tree = (x, z, y, s = 1) => {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.14 * s, 1.6 * s, 7), trunkM);
    tr.position.set(x, y + 0.8 * s, z); tr.castShadow = true; group.add(tr);
    const cr = new THREE.Mesh(new THREE.SphereGeometry(1.05 * s, 9, 7), leafM);
    cr.position.set(x, y + 2.2 * s, z); cr.scale.y = 1.25; cr.castShadow = true; group.add(cr);
  };
  tree(-8.5, -13.8, G2, 1.15); tree(-3, -12.8, G2, 0.95); tree(2.5, -11.2, G2, 1.05);
  tree(-11.5, -11.5, G2, 0.9); tree(6.5, -9.8, G1, 0.85);

  // ---- tarima de fusta + gandules a la piscina (150, oest) ----
  const deckM = new THREE.MeshStandardMaterial({ color: 0xb08d63, roughness: 0.85 });
  box(7.6, 0.06, 6.8, -8.5, PLAT2 + 0.05, 2.2, deckM);
  const gandula = (x, z, ry) => {
    box(0.62, 0.09, 1.7, x, PLAT2 + 0.28, z, deckM, ry);
    const back = box(0.62, 0.09, 0.7, x - Math.sin(ry) * 0.95, PLAT2 + 0.48, z - Math.cos(ry) * 0.95, deckM, ry);
    back.rotation.x = -0.6;
    for (const [dx, dz] of [[-0.24, -0.7], [0.24, -0.7], [-0.24, 0.7], [0.24, 0.7]])
      box(0.06, 0.22, 0.06, x + dx * Math.cos(ry) - dz * Math.sin(ry), PLAT2 + 0.13, z + dx * Math.sin(ry) + dz * Math.cos(ry), deckM);
  };
  gandula(-11.3, 4.6, 0.3); gandula(-10.2, 5.1, 0.3);

  // ---- etiquetes mínimes (cotes clau) ----
  const lab = (t, x, y, z, w) => { const l = makeLabel(t, w); l.position.set(x, y, z); group.add(l); };
  lab(`Plataforma · ${PLAT2.toFixed(1)} m`, 8, PLAT2 + 1.0, 7, 6);
  lab(`Jardí · ${G1.toFixed(1)} m`, 2, G1 + 1.0, -9.5, 5);
  lab(`Jardí · ${G2.toFixed(1)} m`, -6.5, G2 + 1.0, -14.5, 5);
  lab(`Garatge · carrer ${GARAGE.floor.toFixed(1)} m`, GARAGE.c.x, GARAGE.floor + 3.6, GARAGE.c.z + 2.5, 7);

  scene.add(group);
}
