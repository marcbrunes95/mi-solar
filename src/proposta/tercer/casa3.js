// «Tercer dibuix» (Marc, 2026-07-12): el Primer dibuix a 2 PLANTES.
// PB en L a cota 153 amb el garatge (30) i el traster (8) INTEGRATS al volum
// tancat (decisió explícita de Marc: l'ocupació supera el màxim i el HUD ho
// mostra en vermell — proposta per iterar amb l'arquitecte, no per complir).
// P1 petita (estudi/hab. extra + 3r bany) + terrassa solàrium-gimnàs i
// VOLADÍS de 2,5 m a tota la façana sud que fa de porxo cobert.
// Coordenades LOCALS com casa1p.js: x→est, z→sud; barra principal 18,6×8,2.
import * as THREE from 'three';
import { S } from '../../state.js';

export const ENV3_W = 18.6, ENV3_D = 8.2;

const R = (id, nom, x0, z0, x1, z1, tipus = 'int') => ({ id, nom, x0, z0, x1, z1, tipus });
export const ROOMS3_PB = [
  // fila nord: z ∈ [−4.10, −0.45] — el despatx puja a P1; el seu lloc: escala + armaris
  R('suite',      'Suite',            -9.30, -4.10, -4.54, -0.45),
  R('vestidor',   'Vestidor',         -4.54, -4.10, -2.16, -0.45),
  R('bany-suite', 'Bany suite',       -2.16, -4.10, -0.37, -0.45),
  R('escala',     'Escala',           -0.37, -4.10,  1.40, -0.45),
  R('armaris',    'Armaris/instal.',   1.40, -4.10,  3.20, -0.45),
  R('pas',        'Rebedor + pas',    -9.30, -0.45,  3.20,  0.65),
  // fila sud: z ∈ [0.65, 4.10]
  R('hab-1',      'Habitació 1',      -9.30,  0.65, -5.81,  4.10),
  R('hab-2',      'Habitació 2',      -5.81,  0.65, -2.32,  4.10),
  R('bany-2',     'Bany',             -2.32,  0.65, -0.87,  4.10),
  R('safareig',   'Safareig',         -0.87,  0.65,  0.87,  4.10),
  R('rebost',     'Rebost',            0.87,  0.65,  2.03,  4.10),
  R('instal',     'Instal·lacions',    2.03,  0.65,  3.20,  4.10),
  // bloc est
  R('cuina',      'Cuina',             3.20, -4.10,  9.30, -1.65),
  R('menjador',   'Menjador-sala',     3.20, -1.65,  9.30,  4.10),
  // ala NW: ara VOLUM TANCAT integrat (abans garatge obert + traster annex)
  R('garatge',    'Garatge',          -9.30, -9.10, -3.30, -4.10, 'garatge-int'),
  R('traster',    'Traster',          -3.30, -8.10, -1.30, -4.10, 'traster-int'),
  // porxo de PB: tarima sota el voladís (sense pilars ni coberta pròpia)
  R('porxo',      'Porxo (voladís)',   3.50,  4.10,  8.50,  8.10, 'porxo')
];

export const ROOMS3_P1 = [
  R('escala-p1', 'Escala',             -0.37, -4.10,  1.40, -0.45),
  R('estudi',    'Estudi / hab. extra', 1.40, -4.10,  5.00, -0.45),
  R('bany-3',    'Bany 3',              5.00, -4.10,  6.37, -0.45)
];

// llosa del voladís sud (el «porxo cobert» de la imatge de referència)
export const VOLADIS = { x0: -9.30, z0: 4.10, x1: 9.30, z1: 6.60 };

const area = r => (r.x1 - r.x0) * (r.z1 - r.z0);

// petjades per a normativa: tancat = barra + garatge + traster (100%);
// voladis computa al 50% (mateix criteri que el porxo); p1 per al sostre.
export function tercerFootprints() {
  const g = ROOMS3_PB.find(r => r.id === 'garatge'), t = ROOMS3_PB.find(r => r.id === 'traster');
  return {
    tancat: ENV3_W * ENV3_D + area(g) + area(t),
    voladis: (VOLADIS.x1 - VOLADIS.x0) * (VOLADIS.z1 - VOLADIS.z0),
    p1: ROOMS3_P1.reduce((s, r) => s + area(r), 0)
  };
}

// contorn del volum tancat en L (8 vèrtexs, des del NW del garatge), en
// coords d'escena amb la mateixa rotació que el render (rotation.y = casaRot)
export function tercerOutlineScene() {
  const th = (S.casaRot || 0) * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
  return [
    { x: -9.30, z: -9.10 }, { x: -3.30, z: -9.10 }, { x: -3.30, z: -8.10 },
    { x: -1.30, z: -8.10 }, { x: -1.30, z: -4.10 }, { x: 9.30, z: -4.10 },
    { x: 9.30, z: 4.10 }, { x: -9.30, z: 4.10 }
  ].map(p => ({ x: S.posX + p.x * c + p.z * s, z: S.posZ - p.x * s + p.z * c }));
}

function label(text, x, y, z, group) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 56;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(10,14,16,0.72)'; ctx.fillRect(0, 0, 256, 56);
  ctx.fillStyle = '#e8edf0'; ctx.font = '600 21px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(text, 128, 36);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  sp.scale.set(3.4, 0.75, 1); sp.position.set(x, y, z); group.add(sp);
}

let houseG = null;
export function clearTercerHouse(scene) {
  if (!houseG) return;
  scene.remove(houseG);
  houseG.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
  });
  houseG = null;
}

const WIN = {
  petita: { w: 0.7, h: 0.6, sill: 1.55 },
  dormitori: { w: 2.0, h: 1.35, sill: 0.95 },
  cuina: { w: 2.2, h: 1.15, sill: 1.1 },
  vidriera: { h: 2.3, sill: 0.1 }
};
const WIN_SMALL = ['bany-suite', 'bany-2', 'safareig', 'rebost', 'instal', 'vestidor', 'escala', 'armaris'];

export function buildTercerHouse(scene) {
  clearTercerHouse(scene);
  houseG = new THREE.Group();
  const y0 = S.cota, H = S.altPlanta, y1 = y0 + H + 0.25;   // terra de P1/terrassa
  const wallM = new THREE.MeshStandardMaterial({ color: 0xece7dc, roughness: 0.85 });
  const plinthM = new THREE.MeshStandardMaterial({ color: 0x8f887c, roughness: 0.9 });
  const partM = new THREE.MeshStandardMaterial({ color: 0xdcd6cb, roughness: 0.9 });
  const glassM = new THREE.MeshStandardMaterial({ color: 0x2a3a47, roughness: 0.12, metalness: 0.3 });
  const frameM = new THREE.MeshStandardMaterial({ color: 0x2f333a, roughness: 0.55 });
  const fasciaM = new THREE.MeshStandardMaterial({ color: 0xdcd6c9, roughness: 0.8 });
  const roofTopM = new THREE.MeshStandardMaterial({ color: 0x596069, roughness: 0.95 });
  const slabM = new THREE.MeshStandardMaterial({ color: 0xc9c4ba, roughness: 0.95 });
  const deckM = new THREE.MeshStandardMaterial({ color: 0xb08d63, roughness: 0.85 });
  const doorM = new THREE.MeshStandardMaterial({ color: 0x4a3527, roughness: 0.7 });
  const terraM = new THREE.MeshStandardMaterial({ color: 0xd8d2c6, roughness: 0.9 });
  const railM = new THREE.MeshStandardMaterial({ color: 0xbfd8e0, roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.35 });
  const matM = new THREE.MeshStandardMaterial({ color: 0x3a3f45, roughness: 0.95 });
  const seccM = new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.6 });
  const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; houseG.add(b); return b; };

  const hw = ENV3_W / 2, hd = ENV3_D / 2, t = 0.25;
  const gar = ROOMS3_PB.find(r => r.id === 'garatge'), tra = ROOMS3_PB.find(r => r.id === 'traster');

  function win(orient, c, w, h, sill) {
    const y = y0 + sill + h / 2, fr = 0.1;
    if (orient === 'N' || orient === 'S') {
      const z = orient === 'N' ? -hd : hd, sgn = orient === 'N' ? -1 : 1;
      box(w + 0.16, h + 0.16, fr, c, y, z + sgn * 0.1, frameM);
      box(w, h, 0.05, c, y, z + sgn * 0.16, glassM);
    } else {
      const x = orient === 'O' ? -hw : hw, sgn = orient === 'O' ? -1 : 1;
      box(fr, h + 0.16, w + 0.16, x + sgn * 0.1, y, c, frameM);
      box(0.05, h, w, x + sgn * 0.16, y, c, glassM);
    }
  }

  // ---- soleres + sòcols (barra + ala del garatge/traster) ----
  box(ENV3_W + 0.4, 0.15, ENV3_D + 0.4, 0, y0 + 0.075, 0, slabM);
  box(ENV3_W + 0.12, 0.35, ENV3_D + 0.12, 0, y0 + 0.175, 0, plinthM);
  for (const r of [gar, tra]) {
    box(r.x1 - r.x0 + 0.3, 0.15, r.z1 - r.z0 + 0.3, (r.x0 + r.x1) / 2, y0 + 0.075, (r.z0 + r.z1) / 2, slabM);
    box(r.x1 - r.x0 + 0.12, 0.35, r.z1 - r.z0 + 0.12, (r.x0 + r.x1) / 2, y0 + 0.175, (r.z0 + r.z1) / 2, plinthM);
  }

  // ---- perímetre tancat de la barra principal ----
  // nord: només de x=−1.3 (límit de l'ala) cap a l'est; l'ala tanca la resta
  box(hw + 1.3, H, t, (hw - 1.3) / 2, y0 + H / 2, -hd, wallM);
  box(ENV3_W, H, t, 0, y0 + H / 2, hd, wallM);
  box(t, H, ENV3_D, -hw, y0 + H / 2, 0, wallM);
  box(t, H, ENV3_D, hw, y0 + H / 2, 0, wallM);

  // ---- murs de l'ala (volum tancat) ----
  box(gar.x1 - gar.x0, H, t, (gar.x0 + gar.x1) / 2, y0 + H / 2, gar.z0, wallM);      // N garatge
  box(t, H, gar.z1 - gar.z0, gar.x0, y0 + H / 2, (gar.z0 + gar.z1) / 2, wallM);      // O garatge
  box(tra.x1 - tra.x0, H, t, (tra.x0 + tra.x1) / 2, y0 + H / 2, tra.z0, wallM);      // N traster
  box(t, H, tra.z1 - tra.z0, tra.x1, y0 + H / 2, (tra.z0 + tra.z1) / 2, wallM);      // E traster
  box(t, H, tra.z0 - gar.z0, gar.x1, y0 + H / 2, (gar.z0 + tra.z0) / 2, wallM);      // esglaó garatge-traster

  // porta seccional del garatge a la façana OEST (on arriba la rampa): 3 lames + llinda
  for (let i = 0; i < 3; i++)
    box(0.12, 0.72, 3.4, gar.x0 - 0.08, y0 + 0.55 + i * 0.78, (gar.z0 + gar.z1) / 2, seccM);
  box(0.16, 0.3, 3.8, gar.x0 - 0.1, y0 + H - 0.35, (gar.z0 + gar.z1) / 2, frameM);

  // ---- obertures de la barra (per peça, com casa1p) ----
  for (const r of ROOMS3_PB.filter(r => r.tipus === 'int')) {
    if (r.id === 'pas') continue;
    const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
    const wx = r.x1 - r.x0, wz = r.z1 - r.z0;
    if (r.id === 'menjador') {
      win('S', cx, wx * 0.78, WIN.vidriera.h, WIN.vidriera.sill);
      win('E', cz, wz * 0.72, WIN.vidriera.h, WIN.vidriera.sill);
      continue;
    }
    const kind = WIN_SMALL.includes(r.id) ? WIN.petita : (r.id === 'cuina' ? WIN.cuina : WIN.dormitori);
    if (r.z0 <= -hd + 0.01 && r.x0 >= -1.31) win('N', cx, Math.min(kind.w, wx * 0.6), kind.h, kind.sill);
    if (r.z1 >= hd - 0.01) win('S', cx, Math.min(kind.w, wx * 0.6), kind.h, kind.sill);
    if (r.x0 <= -hw + 0.01) win('O', cz, Math.min(kind.w, wz * 0.6), kind.h, kind.sill);
    if (r.x1 >= hw - 0.01) win('E', cz, Math.min(kind.w, wz * 0.6), kind.h, kind.sill);
  }
  // porta d'entrada (façana nord de la barra, a l'est de l'ala) amb llinda
  box(1.15, 2.2, 0.14, 2.3, y0 + 1.1, -hd - 0.06, doorM);
  box(1.45, 0.16, 0.2, 2.3, y0 + 2.3, -hd - 0.07, frameM);

  // ---- envans interiors PB (¾ d'alçada per llegir la distribució) ----
  for (const r of ROOMS3_PB.filter(r => r.tipus === 'int')) {
    const ph = H * 0.75;
    if (Math.abs(r.z0) < hd - 0.05) box(r.x1 - r.x0, ph, 0.09, (r.x0 + r.x1) / 2, y0 + ph / 2, r.z0, partM);
    if (Math.abs(r.x0) < hw - 0.05) box(0.09, ph, r.z1 - r.z0, r.x0, y0 + ph / 2, (r.z0 + r.z1) / 2, partM);
  }
  // envà garatge-traster + porta de pas garatge→casa (al mur nord de la barra)
  box(0.09, H * 0.75, tra.z1 - tra.z0, tra.x0, y0 + H * 0.375, (tra.z0 + tra.z1) / 2, partM);
  box(0.9, 2.05, 0.12, -2.3, y0 + 1.02, gar.z1 + 0.01, doorM);

  if (S.showRoof !== 'off') {
    // ---- terra de P1 / terrassa: llosa sobre TOTA la L + VOLADÍS sud ----
    box(ENV3_W + 0.3, 0.25, ENV3_D + 0.3, 0, y0 + H + 0.125, 0, fasciaM);
    box(gar.x1 - gar.x0 + 0.3, 0.25, gar.z1 - gar.z0 + 0.3, (gar.x0 + gar.x1) / 2, y0 + H + 0.125, (gar.z0 + gar.z1) / 2, fasciaM);
    box(tra.x1 - tra.x0 + 0.3, 0.25, tra.z1 - tra.z0 + 0.3, (tra.x0 + tra.x1) / 2, y0 + H + 0.125, (tra.z0 + tra.z1) / 2, fasciaM);
    box(VOLADIS.x1 - VOLADIS.x0, 0.25, VOLADIS.z1 - VOLADIS.z0, (VOLADIS.x0 + VOLADIS.x1) / 2, y0 + H + 0.125, (VOLADIS.z0 + VOLADIS.z1) / 2, fasciaM);
    // paviment de la terrassa (barra + ala + voladís)
    box(ENV3_W - 0.2, 0.04, ENV3_D - 0.2, 0, y1 + 0.02, 0, terraM);
    box(gar.x1 - gar.x0 - 0.2, 0.04, gar.z1 - gar.z0 - 0.2, (gar.x0 + gar.x1) / 2, y1 + 0.02, (gar.z0 + gar.z1) / 2, terraM);
    box(VOLADIS.x1 - VOLADIS.x0 - 0.2, 0.04, VOLADIS.z1 - VOLADIS.z0 - 0.1, (VOLADIS.x0 + VOLADIS.x1) / 2, y1 + 0.02, (VOLADIS.z0 + VOLADIS.z1) / 2 - 0.05, terraM);

    // ---- barana de vidre perimetral de la terrassa ----
    const rail = (x0, z0, x1, z1) => {
      const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
      const b = box(len, 1.05, 0.06, (x0 + x1) / 2, y1 + 0.55, (z0 + z1) / 2, railM);
      b.rotation.y = -Math.atan2(dz, dx);
    };
    rail(-9.3, -9.1, -3.3, -9.1); rail(-3.3, -9.1, -3.3, -8.1); rail(-3.3, -8.1, -1.3, -8.1);
    rail(-1.3, -8.1, -1.3, -4.1); rail(-1.3, -4.1, 9.3, -4.1);
    rail(9.3, -4.1, 9.3, 6.6); rail(9.3, 6.6, -9.3, 6.6); rail(-9.3, 6.6, -9.3, -9.1);

    // ---- P1: volum estudi + bany 3 sobre la franja nord (cobreix l'escala) ----
    const p0 = ROOMS3_P1[0], p2 = ROOMS3_P1[ROOMS3_P1.length - 1];
    const pw = p2.x1 - p0.x0, pd = p0.z1 - p0.z0, pcx = (p0.x0 + p2.x1) / 2, pcz = (p0.z0 + p0.z1) / 2;
    box(pw, H, pd, pcx, y1 + H / 2, pcz, wallM);
    // finestra correguda de l'estudi + finestreta del bany (cara sud, a la terrassa)
    box(2.9, 1.2, 0.08, (1.40 + 5.00) / 2, y1 + 1.7, p0.z1 + 0.05, glassM);
    box(0.6, 0.55, 0.08, (5.00 + 6.37) / 2, y1 + 1.85, p0.z1 + 0.05, glassM);
    box(1.0, 2.1, 0.1, 0.5, y1 + 1.05, p0.z1 + 0.05, doorM);
    // coberta P1 amb vol i remat fosc
    box(pw + 0.6, 0.2, pd + 0.6, pcx, y1 + H + 0.1, pcz, fasciaM);
    box(pw + 0.35, 0.06, pd + 0.35, pcx, y1 + H + 0.23, pcz, roofTopM);

    // ---- zona gimnàs (estora + 2 aparells esquemàtics) + 2 gandules ----
    box(3.0, 0.06, 2.0, -6.5, y1 + 0.07, -6.5, matM);
    box(0.5, 1.15, 1.3, -7.3, y1 + 0.62, -6.5, frameM);
    box(1.1, 0.55, 0.45, -5.8, y1 + 0.32, -6.9, frameM);
    for (const gx of [3.6, 5.4]) {
      box(0.7, 0.14, 1.9, gx, y1 + 0.2, 1.8, seccM);
      const back = box(0.7, 0.75, 0.1, gx, y1 + 0.55, 0.95, seccM);
      back.rotation.x = -0.5;
    }
  }

  // ---- porxo de PB: NOMÉS tarima (el sostre és el voladís) ----
  const px = ROOMS3_PB.find(r => r.id === 'porxo');
  box(px.x1 - px.x0, 0.07, px.z1 - px.z0, (px.x0 + px.x1) / 2, y0 + 0.185, (px.z0 + px.z1) / 2, deckM);

  // ---- etiquetes de m² (PB + P1 + terrassa) ----
  if (S.showRooms !== 'off') {
    for (const r of ROOMS3_PB) {
      const m2 = area(r).toFixed(1).replace('.', ',');
      label(`${r.nom} · ${m2} m²`, (r.x0 + r.x1) / 2, y0 + H + 0.9, (r.z0 + r.z1) / 2, houseG);
    }
    for (const r of ROOMS3_P1) {
      const m2 = area(r).toFixed(1).replace('.', ',');
      label(`${r.nom} · ${m2} m²`, (r.x0 + r.x1) / 2, y1 + H + 0.9, (r.z0 + r.z1) / 2, houseG);
    }
    const fp = tercerFootprints();
    const terr = fp.tancat + fp.voladis - fp.p1;
    label(`Terrassa solàrium · ${terr.toFixed(0)} m²`, 0, y1 + 2.2, 2.0, houseG);
  }

  houseG.position.set(S.posX, 0, S.posZ);
  houseG.rotation.y = (S.casaRot || 0) * Math.PI / 180;
  houseG.userData.kind = 'casa';
  scene.add(houseG);
}
export function getTercerHouse() { return houseG; }
