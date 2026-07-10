// Casa del «Segon dibuix» (revisió segons la imatge de referència de Marc):
// PAVELLÓ D'UNA PLANTA a la plataforma 150 — volum blanc modular amb panell
// de llistons de fusta al centre-esquerra, vidrieres de sostre a terra amb
// cortines, coberta plana blanca amb vol i PORXO a l'oest sobre la tarima.
// El garatge NO és aquí: està encastat al mur frontal, obrint al carrer.
// Footprint 12,6 × 8,4 m (105,8 m²) — CAP DINS la zona edificable (rot −12°).
import * as THREE from 'three';
import { S } from '../../state.js';
import { PLAT2 } from './zones.js';

export const C2_W = 12.6, C2_D = 8.4;

// petjades per a la normativa: 1 planta + porxo obert (computa 50%)
export function segonFootprints() {
  return { tancat: C2_W * C2_D, porxo: 20, garatge: 0 };
}

export function segonOutlineScene() {
  const hw = C2_W / 2, hd = C2_D / 2;
  const th = (S.casaRot || 0) * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
  return [{ x: -hw, z: -hd }, { x: hw, z: -hd }, { x: hw, z: hd }, { x: -hw, z: hd }]
    .map(p => ({ x: S.posX + p.x * c + p.z * s, z: S.posZ - p.x * s + p.z * c }));
}

// textura de llistons de fusta verticals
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
  const y0 = PLAT2;                    // terra de la casa (150)
  const H = 3.1;                       // alçada del pavelló

  const white = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.85 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x22303c, roughness: 0.1, metalness: 0.35 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2c3036, roughness: 0.6 });
  const curtain = new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.95, side: THREE.DoubleSide });
  const wood = new THREE.MeshStandardMaterial({ map: slatsTexture(), roughness: 0.8 });
  const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; houseG.add(b); return b; };

  // volum principal + sòcol
  box(C2_W, H, C2_D, 0, y0 + H / 2, 0, white);
  box(C2_W + 0.1, 0.3, C2_D + 0.1, 0, y0 + 0.15, 0, dark);

  // FAÇANA AL CARRER (local +z): llistons de fusta al centre-esquerra +
  // vidriera de sostre a terra amb muntants i cortines a la dreta
  box(4.8, H - 0.5, 0.08, -3.4, y0 + (H - 0.5) / 2 + 0.2, hd + 0.06, wood);
  box(6.4, H - 0.55, 0.06, 2.6, y0 + (H - 0.55) / 2 + 0.22, hd + 0.05, glass);
  for (const mx of [0.1, 1.9, 3.7, 5.5]) box(0.07, H - 0.55, 0.1, mx, y0 + (H - 0.55) / 2 + 0.22, hd + 0.06, dark);
  box(2.4, H - 0.8, 0.03, 3.6, y0 + (H - 0.8) / 2 + 0.28, hd - 0.06, curtain);
  box(1.3, H - 0.8, 0.03, 0.9, y0 + (H - 0.8) / 2 + 0.28, hd - 0.06, curtain);

  // façana posterior (jardí 151): finestres correguda + porta
  box(5.6, 1.3, 0.08, -2.4, y0 + 1.9, -hd - 0.05, glass);
  box(1.0, 2.2, 0.1, 3.4, y0 + 1.1, -hd - 0.05, dark);
  // laterals: finestres discretes
  box(0.08, 1.2, 2.4, -hw - 0.05, y0 + 1.8, 0.6, glass);
  box(0.08, 1.2, 2.4, hw + 0.05, y0 + 1.8, -0.6, glass);

  // coberta plana blanca amb vol + remat fosc
  box(C2_W + 1.0, 0.26, C2_D + 1.0, 0, y0 + H + 0.13, 0, white);
  box(C2_W + 0.7, 0.06, C2_D + 0.7, 0, y0 + H + 0.29, 0, dark);

  // PORXO a l'oest (20 m²: 5,2 × 3,85): coberta que continua el pla de la
  // casa sobre dos pilars, obert a la tarima i la piscina
  const px = -hw - 2.6;   // centre del porxo (5,2/2 fora de la façana oest)
  box(5.2, 0.22, C2_D - 0.55, px, y0 + H + 0.11, 0.2, white);
  for (const pz of [hd - 0.7, -hd + 1.2]) box(0.22, H, 0.22, -hw - 4.9, y0 + H / 2, pz, dark);

  houseG.position.set(S.posX, 0, S.posZ);
  houseG.rotation.y = (S.casaRot || 0) * Math.PI / 180;
  houseG.userData.kind = 'casa';
  scene.add(houseG);
}
export function getSegonHouse() { return houseG; }
