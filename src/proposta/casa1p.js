// Casa d'1 planta segons el programa de Marc (2026-07-10). Coordenades LOCALS
// (m): x → est, z → sud; envolvent tancada 18,6 × 8,2 centrada a (0,0).
// Distribució: zona dia (cuina+menjador) a l'EST a tota profunditat (sense
// passadís), zona nit a l'OEST amb passadís central; garatge obert + traster
// al FONS (NW, on arriba la rampa); porxo al sud del menjador.
// Les etiquetes mostren el m² REAL de cada rectangle per iterar amb Marc
// (el programa demana 145 m² interiors; el passadís real fa pujar la suma).
import * as THREE from 'three';
import { S } from '../state.js';

const R = (id, nom, x0, z0, x1, z1, tipus = 'int') => ({ id, nom, x0, z0, x1, z1, tipus });
export const ROOMS = [
  // fila nord (fons): z ∈ [−4.1, −0.45]
  R('suite',      'Suite',        -9.30, -4.10, -4.54, -0.45),
  R('vestidor',   'Vestidor',     -4.54, -4.10, -2.16, -0.45),
  R('bany-suite', 'Bany suite',   -2.16, -4.10, -0.37, -0.45),
  R('despatx',    'Despatx',      -0.37, -4.10,  3.20, -0.45),
  // passadís central de la zona nit
  R('pas',        'Rebedor + pas', -9.30, -0.45,  3.20,  0.65),
  // fila sud: z ∈ [0.65, 4.1]
  R('hab-1',      'Habitació 1',  -9.30,  0.65, -5.81,  4.10),
  R('hab-2',      'Habitació 2',  -5.81,  0.65, -2.32,  4.10),
  R('bany-2',     'Bany',         -2.32,  0.65, -0.87,  4.10),
  R('safareig',   'Safareig',     -0.87,  0.65,  0.87,  4.10),
  R('rebost',     'Rebost',        0.87,  0.65,  2.03,  4.10),
  R('instal',     'Instal·lacions', 2.03, 0.65,  3.20,  4.10),
  // bloc est a tota profunditat (zona dia)
  R('cuina',      'Cuina',         3.20, -4.10,  9.30, -1.65),
  R('menjador',   'Menjador-sala', 3.20, -1.65,  9.30,  4.10),
  // exteriors annexos
  R('garatge',    'Garatge obert', -9.30, -9.10, -3.30, -4.10, 'garatge'),
  R('traster',    'Traster',      -3.30, -8.10, -1.30, -4.10, 'traster'),
  R('porxo',      'Porxo',         3.50,  4.10,  8.50,  8.10, 'porxo')
];

const ENV_W = 18.6, ENV_D = 8.2;   // envolvent tancada (x, z)

const area = r => (r.x1 - r.x0) * (r.z1 - r.z0);
export function planAreas() {
  const a = { interior: 0, porxo: 0, garatge: 0, traster: 0 };
  for (const r of ROOMS) {
    if (r.tipus === 'int') a.interior += area(r); else a[r.tipus] += area(r);
  }
  return a;
}

// petjades per al còmput d'ocupació (tancat = envolvent + traster tancat)
export function planFootprints() {
  const a = planAreas();
  return { tancat: ENV_W * ENV_D + a.traster, porxo: a.porxo, garatge: a.garatge };
}

// perímetre del volum tancat en coords d'escena (control dins/fora),
// aplicant la mateixa rotació que el render (rotation.y = casaRot)
export function planOutlineScene() {
  const hw = ENV_W / 2, hd = ENV_D / 2;
  const th = (S.casaRot || 0) * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
  return [{ x: -hw, z: -hd }, { x: hw, z: -hd }, { x: hw, z: hd }, { x: -hw, z: hd }]
    .map(p => ({ x: S.posX + p.x * c + p.z * s, z: S.posZ - p.x * s + p.z * c }));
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
export function clearPlanHouse(scene) {
  if (!houseG) return;
  scene.remove(houseG);
  houseG.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
  });
  houseG = null;
}

// finestres per peça: mides segons l'ús
const WIN = {
  petita: { w: 0.7, h: 0.6, sill: 1.55 },                       // banys/servei
  dormitori: { w: 2.0, h: 1.35, sill: 0.95 },
  cuina: { w: 2.2, h: 1.15, sill: 1.1 },
  vidriera: { h: 2.3, sill: 0.1 }                               // menjador → porxo/vistes
};
const WIN_SMALL = ['bany-suite', 'bany-2', 'safareig', 'rebost', 'instal', 'vestidor'];

export function buildPlanHouse(scene) {
  clearPlanHouse(scene);
  houseG = new THREE.Group();
  const y0 = S.cota, H = S.altPlanta;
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
  const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; houseG.add(b); return b; };

  const hw = ENV_W / 2, hd = ENV_D / 2, t = 0.25;

  // finestra/vidriera amb marc fosc, encastada a una façana N/S/E/O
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

  // ---- solera + sòcol perimetral ----
  box(ENV_W + 0.4, 0.15, ENV_D + 0.4, 0, y0 + 0.075, 0, slabM);
  box(ENV_W + 0.12, 0.35, ENV_D + 0.12, 0, y0 + 0.175, 0, plinthM);
  for (const r of ROOMS.filter(r => r.tipus !== 'int')) box(r.x1 - r.x0, 0.15, r.z1 - r.z0, (r.x0 + r.x1) / 2, y0 + 0.075, (r.z0 + r.z1) / 2, slabM);

  // ---- perímetre tancat ----
  box(ENV_W, H, t, 0, y0 + H / 2, -hd, wallM); box(ENV_W, H, t, 0, y0 + H / 2, hd, wallM);
  box(t, H, ENV_D, -hw, y0 + H / 2, 0, wallM); box(t, H, ENV_D, hw, y0 + H / 2, 0, wallM);

  // ---- obertures per peça, segons la façana que toca cada habitació ----
  for (const r of ROOMS.filter(r => r.tipus === 'int')) {
    if (r.id === 'pas') continue;
    const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
    const wx = r.x1 - r.x0, wz = r.z1 - r.z0;
    if (r.id === 'menjador') {
      // vidrieres de sòl a sostre cap al porxo (S) i cap a les vistes (E)
      win('S', cx, wx * 0.78, WIN.vidriera.h, WIN.vidriera.sill);
      win('E', cz, wz * 0.72, WIN.vidriera.h, WIN.vidriera.sill);
      continue;
    }
    const kind = WIN_SMALL.includes(r.id) ? WIN.petita : (r.id === 'cuina' ? WIN.cuina : WIN.dormitori);
    if (r.z0 <= -hd + 0.01) win('N', cx, Math.min(kind.w, wx * 0.6), kind.h, kind.sill);
    if (r.z1 >= hd - 0.01) win('S', cx, Math.min(kind.w, wx * 0.6), kind.h, kind.sill);
    if (r.x0 <= -hw + 0.01) win('O', cz, Math.min(kind.w, wz * 0.6), kind.h, kind.sill);
    if (r.x1 >= hw - 0.01) win('E', cz, Math.min(kind.w, wz * 0.6), kind.h, kind.sill);
  }
  // porta d'entrada (façana nord, arribant del garatge) amb llinda
  box(1.15, 2.2, 0.14, -1.0, y0 + 1.1, -hd - 0.06, doorM);
  box(1.45, 0.16, 0.2, -1.0, y0 + 2.3, -hd - 0.07, frameM);

  // ---- envans interiors (alçats 3/4 per llegir la distribució) ----
  for (const r of ROOMS.filter(r => r.tipus === 'int')) {
    const ph = H * 0.75;
    if (Math.abs(r.z0) < hd - 0.05) box(r.x1 - r.x0, ph, 0.09, (r.x0 + r.x1) / 2, y0 + ph / 2, r.z0, partM);
    if (Math.abs(r.x0) < hw - 0.05) box(0.09, ph, r.z1 - r.z0, r.x0, y0 + ph / 2, (r.z0 + r.z1) / 2, partM);
  }

  // ---- traster tancat amb porta i coberta pròpia ----
  const tr = ROOMS.find(r => r.id === 'traster');
  const tcx = (tr.x0 + tr.x1) / 2, tcz = (tr.z0 + tr.z1) / 2;
  box(tr.x1 - tr.x0, 2.5, 0.15, tcx, y0 + 1.25, tr.z0, wallM);
  box(0.15, 2.5, tr.z1 - tr.z0, tr.x0, y0 + 1.25, tcz, wallM);
  box(0.15, 2.5, tr.z1 - tr.z0, tr.x1, y0 + 1.25, tcz, wallM);
  box(0.9, 2.05, 0.1, tcx, y0 + 1.02, tr.z1 - 0.02, doorM);
  box(tr.x1 - tr.x0 + 0.25, 0.14, tr.z1 - tr.z0 + 0.25, tcx, y0 + 2.57, tcz, fasciaM);

  // ---- porxo (tarima de fusta) i garatge obert: pilars + coberta amb remat ----
  for (const id of ['porxo', 'garatge']) {
    const r = ROOMS.find(q => q.id === id);
    const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
    if (id === 'porxo') box(r.x1 - r.x0, 0.07, r.z1 - r.z0, cx, y0 + 0.185, cz, deckM);
    for (const [px, pz] of [[r.x0 + 0.25, r.z0 + 0.25], [r.x1 - 0.25, r.z0 + 0.25], [r.x0 + 0.25, r.z1 - 0.25], [r.x1 - 0.25, r.z1 - 0.25]])
      box(0.22, 2.7, 0.22, px, y0 + 1.35, pz, frameM);
    box(r.x1 - r.x0 + 0.4, 0.18, r.z1 - r.z0 + 0.4, cx, y0 + 2.79, cz, fasciaM);
    box(r.x1 - r.x0 + 0.1, 0.05, r.z1 - r.z0 + 0.1, cx, y0 + 2.9, cz, roofTopM);
  }

  // ---- coberta plana amb vol i remat de grava fosca ----
  if (S.showRoof !== 'off') {
    box(ENV_W + 0.9, 0.25, ENV_D + 0.9, 0, y0 + H + 0.125, 0, fasciaM);
    box(ENV_W + 0.6, 0.07, ENV_D + 0.6, 0, y0 + H + 0.285, 0, roofTopM);
  }

  // etiquetes amb el m² real de cada peça
  if (S.showRooms !== 'off') for (const r of ROOMS) {
    const m2 = area(r).toFixed(1).replace('.', ',');
    label(`${r.nom} · ${m2} m²`, (r.x0 + r.x1) / 2, y0 + H + 0.9, (r.z0 + r.z1) / 2, houseG);
  }

  houseG.position.set(S.posX, 0, S.posZ);
  houseG.rotation.y = (S.casaRot || 0) * Math.PI / 180;
  houseG.userData.kind = 'casa';
  scene.add(houseG);
}
export function getPlanHouse() { return houseG; }
