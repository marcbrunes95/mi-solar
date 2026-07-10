// Explanada (plataforma translúcida a la cota), volumen de la casa (caja o L
// abierta al SE) y piscina del jardín.
import * as THREE from 'three';
import { S } from './state.js';

let pad = null, padEdge = null, houseGroup = null, poolGroup = null;

export function buildPad(scene) {
  if (pad) { scene.remove(pad); pad.geometry.dispose(); pad.material.dispose(); pad = null; }
  if (padEdge) { scene.remove(padEdge); padEdge.geometry.dispose(); padEdge.material.dispose(); padEdge = null; }
  if (!S.padOn) return;   // «Primer dibuix»: la plataforma va estampada al DEM
  const pw = S.fW + 2 * S.margen, pd = S.fD + 2 * S.margen;
  const g = new THREE.PlaneGeometry(pw, pd); g.rotateX(-Math.PI / 2);
  pad = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xeef2f4, transparent: true, opacity: 0.32, roughness: 0.9, side: THREE.DoubleSide }));
  pad.position.set(S.posX, S.cota, S.posZ);
  pad.userData.kind = 'explanada';
  scene.add(pad);

  const hw = pw / 2, hd = pd / 2;
  const pts = [new THREE.Vector3(-hw, 0, -hd), new THREE.Vector3(hw, 0, -hd), new THREE.Vector3(hw, 0, hd), new THREE.Vector3(-hw, 0, hd), new THREE.Vector3(-hw, 0, -hd)];
  padEdge = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x33d6be }));
  padEdge.position.set(S.posX, S.cota + 0.01, S.posZ);
  scene.add(padEdge);
}

// ---- materiales reutilizables de la casa ----
function houseMats() {
  return {
    wall: new THREE.MeshStandardMaterial({ color: 0xeae4da, roughness: 0.85 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x2a3742, roughness: 0.25, metalness: 0.1, side: THREE.DoubleSide }),
    door: new THREE.MeshStandardMaterial({ color: 0x4a3b30, roughness: 0.7 }),
    roof: new THREE.MeshStandardMaterial({ color: 0x59636e, roughness: 0.8 }),
    parapet: new THREE.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 0.85 })
  };
}

// ala/caja rectangular maciza centrada en (cx,cz) local, tamaño (w × d), altura bh
function wing(group, mat, cx, cz, w, d, y0, bh) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, bh, d), mat);
  b.position.set(cx, y0 + bh / 2, cz); b.castShadow = true; b.receiveShadow = true;
  group.add(b);
  return { cx, cz, w, d };
}

// acristalamiento por planta a lo largo de una fachada (mira hacia +z si ry=0, +x si ry=π/2)
function glaze(group, glass, cx, cz, len, ry, y0) {
  const eps = 0.03, wh = 1.35, ww = Math.max(1, len * 0.82);
  for (let f = 0; f < S.plantas; f++) {
    const yy = y0 + f * S.altPlanta + S.altPlanta * 0.55;
    const w = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), glass);
    const off = eps;
    if (ry === 0) w.position.set(cx, yy, cz + off);
    else w.position.set(cx + off, yy, cz);
    w.rotation.y = ry;
    group.add(w);
  }
}

// losa plana + petillo sobre una caja (cx,cz,w,d)
function flatRoof(group, mats, r, yr) {
  const slab = new THREE.Mesh(new THREE.BoxGeometry(r.w + 0.2, 0.28, r.d + 0.2), mats.roof);
  slab.position.set(r.cx, yr + 0.14, r.cz); slab.castShadow = true; group.add(slab);
  const ph = 0.45, t = 0.15;
  [[r.cx, r.cz + r.d / 2], [r.cx, r.cz - r.d / 2]].forEach(p => { const b = new THREE.Mesh(new THREE.BoxGeometry(r.w, ph, t), mats.parapet); b.position.set(p[0], yr + ph / 2, p[1]); group.add(b); });
  [[r.cx + r.w / 2, r.cz], [r.cx - r.w / 2, r.cz]].forEach(p => { const b = new THREE.Mesh(new THREE.BoxGeometry(t, ph, r.d), mats.parapet); b.position.set(p[0], yr + ph / 2, p[1]); group.add(b); });
}

export function clearHouse(scene) {
  if (!houseGroup) return;
  scene.remove(houseGroup);
  houseGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  houseGroup = null;
}

export function buildHouse(scene) {
  clearHouse(scene);
  houseGroup = new THREE.Group();
  const m = houseMats();
  const bh = S.plantas * S.altPlanta, y0 = S.cota, yr = y0 + bh;
  const hw = S.fW / 2, hd = S.fD / 2;

  if (S.shape === 'L') {
    // muesca recortada en la esquina SE (+x,+z) → la L abre hacia el sud-este
    const nx = S.fW * S.notch, nz = S.fD * S.notch;
    const w1 = wing(houseGroup, m.wall, 0, -nz / 2, S.fW, S.fD - nz, y0, bh);          // ala norte (ancho completo)
    const w2 = wing(houseGroup, m.wall, -nx / 2, hd - nz / 2, S.fW - nx, nz, y0, bh);                       // ala oeste (franja sur)
    // acristalamiento hacia el jardín SE
    glaze(houseGroup, m.glass, -nx / 2, hd, S.fW - nx, 0, y0);          // cara sur del ala oeste (+z)
    glaze(houseGroup, m.glass, hw, -nz / 2, S.fD - nz, Math.PI / 2, y0); // cara este del ala norte (+x)
    // puerta en la cara sur
    const door = new THREE.Mesh(new THREE.BoxGeometry(1, 2.1, 0.12), m.door);
    door.position.set(-nx / 2, y0 + 1.05, hd + 0.06); houseGroup.add(door);
    if (S.roof === 'flat') { flatRoof(houseGroup, m, w1, yr); flatRoof(houseGroup, m, w2, yr); }
    else { addGable(houseGroup, m, 0, -nz / 2, S.fW, S.fD - nz, yr); }
  } else {
    // caja (o cuadrado si fW = fD)
    const r = wing(houseGroup, m.wall, 0, 0, S.fW, S.fD, y0, bh);
    glaze(houseGroup, m.glass, 0, hd, S.fW, 0, y0);          // sur (+z)
    glaze(houseGroup, m.glass, hw, 0, S.fD, Math.PI / 2, y0); // este (+x)
    const door = new THREE.Mesh(new THREE.BoxGeometry(1, 2.1, 0.12), m.door);
    door.position.set(0, y0 + 1.05, hd + 0.06); houseGroup.add(door);
    if (S.roof === 'flat') flatRoof(houseGroup, m, r, yr);
    else addGable(houseGroup, m, 0, 0, S.fW, S.fD, yr);
  }

  houseGroup.position.set(S.posX, 0, S.posZ);
  houseGroup.userData.kind = 'casa';
  scene.add(houseGroup);
}

function addGable(group, mats, cx, cz, w, d, yr) {
  const hwx = w / 2, hdz = d / 2 + 0.35, rh = S.roofH;
  const v = [cx - hwx, yr, cz - hdz, cx - hwx, yr, cz + hdz, cx - hwx, yr + rh, cz, cx + hwx, yr, cz - hdz, cx + hwx, yr, cz + hdz, cx + hwx, yr + rh, cz];
  const idx = [0, 2, 5, 0, 5, 3, 1, 4, 5, 1, 5, 2, 0, 1, 2, 3, 5, 4];
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); rg.setIndex(idx); rg.computeVertexNormals();
  const roof = new THREE.Mesh(rg, mats.roof); roof.castShadow = true; roof.receiveShadow = true; group.add(roof);
}

export function buildPool(scene) {
  if (poolGroup) { scene.remove(poolGroup); poolGroup.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); poolGroup = null; }
  if (S.pool !== 'on') return;
  poolGroup = new THREE.Group();
  const w = S.poolW, d = S.poolD, top = (S.poolCota || S.cota) + 0.02;
  // vaso de obra (visible si el terreno cae junto a la piscina: no queda "colgada")
  const shell = new THREE.Mesh(new THREE.BoxGeometry(w + 0.7, 1.6, d + 0.7), new THREE.MeshStandardMaterial({ color: 0xc9c2b4, roughness: 0.92 }));
  shell.position.set(0, top - 0.9, 0); shell.receiveShadow = true; shell.castShadow = true; poolGroup.add(shell);
  // borde/coronación de piedra clara
  const cope = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.2, d + 0.8), new THREE.MeshStandardMaterial({ color: 0xd8d3c8, roughness: 0.9 }));
  cope.position.set(0, top - 0.1, 0); cope.receiveShadow = true; poolGroup.add(cope);
  // lámina de agua
  const water = new THREE.Mesh(new THREE.BoxGeometry(w, 0.3, d), new THREE.MeshStandardMaterial({ color: 0x2f8fc7, transparent: true, opacity: 0.78, roughness: 0.15, metalness: 0.2 }));
  water.position.set(0, top - 0.05, 0); poolGroup.add(water);
  poolGroup.position.set(S.poolX, 0, S.poolZ);
  poolGroup.userData.kind = 'piscina';
  scene.add(poolGroup);
}

export function getHouse() { return houseGroup; }
export function getPool() { return poolGroup; }
export function getPad() { return pad; }
