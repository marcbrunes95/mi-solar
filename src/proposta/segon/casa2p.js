// Casa del «Segon dibuix»: volum modular blanc de 2 plantes segons la imatge
// de referència de Marc — SOTERRANI D'ENTRADA a la plataforma 150 (porta de
// garatge + porta independent) i PLANTA DE VIDA a 153 amb panell de llistons
// de fusta a l'esquerra i vidriera de sostre a terra amb cortines a la dreta.
// Footprint 12,6 × 8,4 m (105,8 m²) — CAP DINS la zona edificable (rot −12°).
import * as THREE from 'three';
import { S } from '../../state.js';
import { PLAT2 } from './zones.js';

export const C2_W = 12.6, C2_D = 8.4, C2_BASE = PLAT2;   // soterrani a 150

export function segonFootprints() {
  return { tancat: C2_W * C2_D, porxo: 0, garatge: 0 };   // garatge dins del volum
}

export function segonOutlineScene() {
  const hw = C2_W / 2, hd = C2_D / 2;
  const th = (S.casaRot || 0) * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
  return [{ x: -hw, z: -hd }, { x: hw, z: -hd }, { x: hw, z: hd }, { x: -hw, z: hd }]
    .map(p => ({ x: S.posX + p.x * c + p.z * s, z: S.posZ - p.x * s + p.z * c }));
}

// textura de llistons de fusta verticals (façana superior esquerra)
let _slats = null;
function slatsTexture() {
  if (_slats) return _slats;
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  for (let x = 0; x < 256; x += 16) {
    const v = 150 + ((x / 16 * 37) % 40 | 0);
    g.fillStyle = `rgb(${v},${(v * 0.68) | 0},${(v * 0.38) | 0})`;
    g.fillRect(x, 0, 13, 256);
    g.fillStyle = 'rgba(30,20,10,0.9)'; g.fillRect(x + 13, 0, 3, 256);
  }
  _slats = new THREE.CanvasTexture(c);
  _slats.wrapS = _slats.wrapT = THREE.RepeatWrapping;
  _slats.repeat.set(2.4, 1);
  return _slats;
}

let houseG = null;
export function clearSegonHouse(scene) {
  if (!houseG) return;
  scene.remove(houseG);
  houseG.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) { if (o.material.map && o.material.map !== _slats) o.material.map.dispose(); o.material.dispose(); }
  });
  houseG = null;
}

export function buildSegonHouse(scene) {
  clearSegonHouse(scene);
  houseG = new THREE.Group();
  const hw = C2_W / 2, hd = C2_D / 2;
  const yB = C2_BASE;                 // terra soterrani (150)
  const hB = S.cota - C2_BASE;        // alçada soterrani (3,0)
  const yL = S.cota;                  // terra planta de vida (153)
  const hL = 3.0;

  const white = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.85 });
  const white2 = new THREE.MeshStandardMaterial({ color: 0xe7e3da, roughness: 0.85 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x22303c, roughness: 0.1, metalness: 0.35 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.6 });
  const curtain = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.95, side: THREE.DoubleSide });
  const wood = new THREE.MeshStandardMaterial({ map: slatsTexture(), roughness: 0.8 });
  const conc = new THREE.MeshStandardMaterial({ color: 0xd6d1c6, roughness: 0.9 });
  const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; houseG.add(b); return b; };

  // ---- SOTERRANI (150→153): cos blanc amb porta de garatge i porta d'entrada
  box(C2_W, hB, C2_D, 0, yB + hB / 2, 0, white2);
  // porta de garatge (façana frontal, meitat est) + brancals
  box(3.6, 2.5, 0.12, 2.6, yB + 1.25, hd + 0.05, dark);
  box(0.18, 2.5, 0.2, 0.7, yB + 1.25, hd + 0.05, white);
  box(0.18, 2.5, 0.2, 4.5, yB + 1.25, hd + 0.05, white);
  // porta d'entrada independent + finestreta del soterrani
  box(1.05, 2.25, 0.12, -1.2, yB + 1.12, hd + 0.05, dark);
  box(1.6, 0.7, 0.1, -3.9, yB + 1.9, hd + 0.05, glass);

  // ---- PLANTA DE VIDA (153→156), lleuger voladís cap al carrer
  const ov = 0.7;   // voladís frontal
  box(C2_W + 0.5, hL, C2_D + ov, 0.0, yL + hL / 2, ov / 2, white);
  // panell de llistons de fusta (esquerra) — de sostre a terra
  const woodP = box(5.4, hL - 0.5, 0.08, -3.2, yL + (hL - 0.5) / 2 + 0.22, hd + ov + 0.3, wood);
  woodP.material.map.repeat.set(2.2, 1);
  // vidriera de sostre a terra (dreta) amb muntants i cortines
  box(6.0, hL - 0.55, 0.06, 3.1, yL + (hL - 0.55) / 2 + 0.24, hd + ov + 0.29, glass);
  for (const mx of [0.6, 2.3, 4.0, 5.6]) box(0.07, hL - 0.55, 0.1, mx, yL + (hL - 0.55) / 2 + 0.24, hd + ov + 0.3, dark);
  box(2.6, hL - 0.8, 0.03, 4.4, yL + (hL - 0.8) / 2 + 0.3, hd + ov + 0.2, curtain);   // cortina
  box(1.4, hL - 0.8, 0.03, 1.3, yL + (hL - 0.8) / 2 + 0.3, hd + ov + 0.2, curtain);
  // finestres laterals discretes
  box(0.08, 1.2, 2.2, -hw - 0.28, yL + 1.7, -1.0, glass);
  box(0.08, 1.2, 2.2, hw + 0.28, yL + 1.7, -1.0, glass);
  // coberta plana amb cantell blanc i grava fosca
  box(C2_W + 1.0, 0.28, C2_D + ov + 0.5, 0, yL + hL + 0.14, ov / 2, white);
  box(C2_W + 0.7, 0.06, C2_D + ov + 0.2, 0, yL + hL + 0.31, ov / 2, dark);

  // ---- ESCALA EXTERIOR destacada: plataforma 150 → jardí/planta de vida 153
  const steps = 16, rise = (yL - yB) / steps, run = 0.29;
  for (let i = 0; i < steps; i++) {
    box(1.5, rise, run + 0.04, -hw - 1.1, yB + rise * (i + 0.5), hd - i * run, conc);
  }
  // llosa d'arribada + muret-barana blanc de l'escala
  box(1.5, 0.15, 1.2, -hw - 1.1, yL + 0.075, hd - steps * run - 0.5, conc);
  box(0.12, 1.0, steps * run + 1.6, -hw - 1.82, yB + (yL - yB) / 2 + 0.5, hd - (steps * run) / 2 - 0.2, white);

  houseG.position.set(S.posX, 0, S.posZ);
  houseG.rotation.y = (S.casaRot || 0) * Math.PI / 180;
  houseG.userData.kind = 'casa';
  scene.add(houseG);
}
export function getSegonHouse() { return houseG; }
