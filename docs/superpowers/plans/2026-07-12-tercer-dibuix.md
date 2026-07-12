# Tercer dibuix — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 4a versió commutable «Tercer dibuix»: el Primer dibuix a 2 plantes amb garatge+traster integrats al volum tancat de PB (en L), P1 petita (estudi + 3r bany) amb terrassa solàrium-gimnàs i voladís de 2,5 m a la façana sud fent de porxo cobert.

**Architecture:** Nou mòdul `src/proposta/tercer/casa3.js` (dades ROOMS3 + petjades + contorn L + render), que reutilitza SENSE CANVIS el terreny/rampa/murs del Primer dibuix (`applyPrimerTerrain`, `rampa.js`, `murs.js`). Integració al commutador (`versions.js`, `index.html`, `main.js`, `ui.js`).

**Tech Stack:** Vite 5 + Three.js 0.160, vitest.

## Global Constraints

- Cotes del Primer dibuix: casa a **153**, terrassa davantera **149**, rampa **14%** pel costat MUR («Oest» legal = segment C→A), posició `posX:-2, posZ:-4.75, casaRot:-18.2`.
- Decisió explícita de Marc: garatge a PB **encara que** ocupació ~214 > 164,11 i volum «fora» — HUD honest en vermell, MAI maquillar números.
- Criteri d'ocupació: tancat 100% (garatge i traster INCLOSOS) · voladís 50% (com porxo) — via `ocupacioDesglossada` existent.
- Sostre: PB 190,5 + P1 ~24,6 ≈ **215 ≤ 246,17 ✓**.
- Convenció local de la casa: x→est, z→sud; envolvent principal 18,6×8,2 centrada a (0,0).
- UI en català/castellà; estil de codi i materials com `casa1p.js`.

---

### Task 1: Geometria i dades de casa3 (TDD)

**Files:**
- Create: `src/proposta/tercer/casa3.js` (només la part de dades en aquest task)
- Test: `tests/tercer.test.js`

**Interfaces:**
- Produces: `ROOMS3_PB` (array de `{id,nom,x0,z0,x1,z1,tipus}`), `ROOMS3_P1` (idem), `VOLADIS = {x0:-9.30, z0:4.10, x1:9.30, z1:6.60}`, `ENV3_W=18.6`, `ENV3_D=8.2`, `tercerFootprints() → {tancat, voladis, p1}`, `tercerOutlineScene() → [{x,z}×8]` (L amb rotació `S.casaRot` i posició `S.posX/S.posZ`).

- [ ] **Step 1: Write the failing test**

```js
// tests/tercer.test.js
import { describe, it, expect, beforeAll } from 'vitest';
import { buildPlot } from '../src/parcela.js';
import { S, DEFAULTS, NORM } from '../src/state.js';
import { ROOMS3_PB, ROOMS3_P1, VOLADIS, tercerFootprints, tercerOutlineScene } from '../src/proposta/tercer/casa3.js';

beforeAll(() => {
  buildPlot();
  Object.assign(S, DEFAULTS, { cota: 153, posX: -2, posZ: -4.75, casaRot: -18.2 });
});

describe('Tercer dibuix · programa', () => {
  it('PB tancat ≈ 190,5 m² (envolvent + garatge 30 + traster 8)', () => {
    const fp = tercerFootprints();
    expect(fp.tancat).toBeGreaterThan(189.5);
    expect(fp.tancat).toBeLessThan(191.5);
  });
  it('P1: estudi + bany 3 entre 17 i 20 m²; franja total ~24,6', () => {
    const a = id => { const r = ROOMS3_P1.find(q => q.id === id); return (r.x1 - r.x0) * (r.z1 - r.z0); };
    expect(a('estudi') + a('bany-3')).toBeGreaterThan(17);
    expect(a('estudi') + a('bany-3')).toBeLessThan(20);
    expect(tercerFootprints().p1).toBeCloseTo(24.6, 0);
  });
  it('sostre DINS de norma i ocupació FORA (decisió explícita de Marc)', () => {
    const fp = tercerFootprints();
    expect(fp.tancat + fp.p1).toBeLessThan(NORM.edifMax);            // ~215 ≤ 246,17
    expect(fp.tancat + fp.voladis * 0.5).toBeGreaterThan(NORM.ocupMax); // ~214 > 164,11
  });
  it('escala de PB i arribada de P1 coincideixen en planta', () => {
    const pb = ROOMS3_PB.find(r => r.id === 'escala');
    const p1 = ROOMS3_P1.find(r => r.id === 'escala-p1');
    for (const k of ['x0', 'z0', 'x1', 'z1']) expect(pb[k]).toBeCloseTo(p1[k], 5);
  });
});

describe('Tercer dibuix · geometria', () => {
  it('voladís: banda 18,6 × 2,5 arran de la façana sud (z=4,10)', () => {
    expect(VOLADIS.z0).toBeCloseTo(4.10, 5);
    expect(VOLADIS.z1 - VOLADIS.z0).toBeCloseTo(2.5, 5);
    expect(VOLADIS.x1 - VOLADIS.x0).toBeCloseTo(18.6, 5);
  });
  it('contorn en L: 8 vèrtexs; sense rotació el NW del garatge és (−9,3, −9,1)', () => {
    const rot = S.casaRot, px = S.posX, pz = S.posZ;
    Object.assign(S, { casaRot: 0, posX: 0, posZ: 0 });
    const o = tercerOutlineScene();
    expect(o.length).toBe(8);
    expect(o[0].x).toBeCloseTo(-9.3, 5);
    expect(o[0].z).toBeCloseTo(-9.1, 5);
    Object.assign(S, { casaRot: rot, posX: px, posZ: pz });
    const r = tercerOutlineScene();
    expect(r[0].x).not.toBeCloseTo(-9.3, 1);   // la rotació s'aplica
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run tests/tercer.test.js`
Expected: FAIL — "Failed to load … casa3.js" (el mòdul no existeix).

- [ ] **Step 3: Write the data part of casa3.js**

```js
// src/proposta/tercer/casa3.js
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

// contorn del volum tancat en L (8 vèrtexs, sentit horari des del NW del
// garatge), en coords d'escena amb la rotació del render (rotation.y)
export function tercerOutlineScene() {
  const th = (S.casaRot || 0) * Math.PI / 180, c = Math.cos(th), s = Math.sin(th);
  return [
    { x: -9.30, z: -9.10 }, { x: -3.30, z: -9.10 }, { x: -3.30, z: -8.10 },
    { x: -1.30, z: -8.10 }, { x: -1.30, z: -4.10 }, { x: 9.30, z: -4.10 },
    { x: 9.30, z: 4.10 }, { x: -9.30, z: 4.10 }
  ].map(p => ({ x: S.posX + p.x * c + p.z * s, z: S.posZ - p.x * s + p.z * c }));
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run tests/tercer.test.js`
Expected: PASS (6 tests). Nota: `tancat` = 18.6·8.2 + 30 + 8 = 190,52 ✓; `p1` = (1.77+3.60+1.37)·3.65 = 24,6 ✓.

- [ ] **Step 5: Commit**

```bash
git add tests/tercer.test.js src/proposta/tercer/casa3.js
git commit -m "feat: dades del Tercer dibuix (PB en L amb garatge integrat, P1, voladis)"
```

---

### Task 2: Render de la casa (buildTercerHouse)

**Files:**
- Modify: `src/proposta/tercer/casa3.js` (afegir render al final)

**Interfaces:**
- Consumes: `ROOMS3_PB`, `ROOMS3_P1`, `VOLADIS`, `ENV3_W/D` del Task 1; `S.cota`, `S.altPlanta`, `S.casaRot`, `S.posX/Z`, `S.showRoof`, `S.showRooms`.
- Produces: `buildTercerHouse(scene)`, `clearTercerHouse(scene)`.

- [ ] **Step 1: Afegir el render a casa3.js** (mateixos materials i helpers que `casa1p.js`; codi complet):

```js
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

  // ---- soleres + sòcols (barra + ala) ----
  box(ENV3_W + 0.4, 0.15, ENV3_D + 0.4, 0, y0 + 0.075, 0, slabM);
  box(ENV3_W + 0.12, 0.35, ENV3_D + 0.12, 0, y0 + 0.175, 0, plinthM);
  for (const r of [gar, tra]) {
    box(r.x1 - r.x0 + 0.3, 0.15, r.z1 - r.z0 + 0.3, (r.x0 + r.x1) / 2, y0 + 0.075, (r.z0 + r.z1) / 2, slabM);
    box(r.x1 - r.x0 + 0.12, 0.35, r.z1 - r.z0 + 0.12, (r.x0 + r.x1) / 2, y0 + 0.175, (r.z0 + r.z1) / 2, plinthM);
  }

  // ---- perímetre tancat de la barra principal ----
  // nord: només del límit de l'ala (x=−1.3) cap a l'est (l'ala tanca la resta)
  box(hw + 1.3, H, t, (hw - 1.3) / 2 + 1.3 - hw + (hw + 1.3) / 2, 0, 0, wallM); // substituïda a sota per claredat
  houseG.remove(houseG.children[houseG.children.length - 1]);
  box(hw - (-1.3), H, t, (-1.3 + hw) / 2, y0 + H / 2, -hd, wallM);
  box(ENV3_W, H, t, 0, y0 + H / 2, hd, wallM);
  box(t, H, ENV3_D, -hw, y0 + H / 2, 0, wallM);
  box(t, H, ENV3_D, hw, y0 + H / 2, 0, wallM);

  // ---- murs de l'ala del garatge/traster (volum tancat) ----
  box(gar.x1 - gar.x0, H, t, (gar.x0 + gar.x1) / 2, y0 + H / 2, gar.z0, wallM);          // N garatge
  box(t, H, gar.z1 - gar.z0, gar.x0, y0 + H / 2, (gar.z0 + gar.z1) / 2, wallM);          // O garatge (porta seccional)
  box(tra.x1 - tra.x0, H, t, (tra.x0 + tra.x1) / 2, y0 + H / 2, tra.z0, wallM);          // N traster
  box(t, H, tra.z1 - tra.z0, tra.x1, y0 + H / 2, (tra.z0 + tra.z1) / 2, wallM);          // E traster
  box(t, H, gar.z1 - tra.z0 - (tra.z1 - tra.z0), gar.x1, y0 + H / 2, (gar.z0 + tra.z0) / 2, wallM); // esglaó garatge-traster

  // porta seccional del garatge a la façana OEST (on arriba la rampa): 3 lames
  for (let i = 0; i < 3; i++)
    box(0.12, 0.72, 3.4, gar.x0 - 0.08, y0 + 0.55 + i * 0.78, (gar.z0 + gar.z1) / 2, new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.6 }));
  box(0.16, 0.3, 3.8, gar.x0 - 0.1, y0 + H - 0.35, (gar.z0 + gar.z1) / 2, frameM);       // llinda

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
  // porta d'entrada (façana nord de la barra, a l'est de l'ala)
  box(1.15, 2.2, 0.14, 2.3, y0 + 1.1, -hd - 0.06, doorM);
  box(1.45, 0.16, 0.2, 2.3, y0 + 2.3, -hd - 0.07, frameM);

  // ---- envans interiors PB (¾ d'alçada) ----
  for (const r of ROOMS3_PB.filter(r => r.tipus === 'int')) {
    const ph = H * 0.75;
    if (Math.abs(r.z0) < hd - 0.05) box(r.x1 - r.x0, ph, 0.09, (r.x0 + r.x1) / 2, y0 + ph / 2, r.z0, partM);
    if (Math.abs(r.x0) < hw - 0.05) box(0.09, ph, r.z1 - r.z0, r.x0, y0 + ph / 2, (r.z0 + r.z1) / 2, partM);
  }
  // envà garatge-traster + porta de pas garatge→casa
  box(0.09, H * 0.75, tra.z1 - tra.z0, tra.x0, y0 + H * 0.375, (tra.z0 + tra.z1) / 2, partM);
  box(0.9, 2.05, 0.12, -2.3, y0 + 1.02, gar.z1 + 0.01, doorM);

  // ---- terra de P1 / terrassa: llosa sobre TOTA la L + VOLADÍS sud ----
  if (S.showRoof !== 'off') {
    box(ENV3_W + 0.3, 0.25, ENV3_D + 0.3, 0, y0 + H + 0.125, 0, fasciaM);
    box(gar.x1 - gar.x0 + 0.3, 0.25, gar.z1 - gar.z0 + 0.3, (gar.x0 + gar.x1) / 2, y0 + H + 0.125, (gar.z0 + gar.z1) / 2, fasciaM);
    box(tra.x1 - tra.x0 + 0.3, 0.25, tra.z1 - tra.z0 + 0.3, (tra.x0 + tra.x1) / 2, y0 + H + 0.125, (tra.z0 + tra.z1) / 2, fasciaM);
    // voladís (2,5 m més enllà de la façana sud, tota la llargada)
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

    // ---- P1: volum estudi + bany 3 sobre la franja nord ----
    const p0 = ROOMS3_P1[0], p2 = ROOMS3_P1[ROOMS3_P1.length - 1];
    const pw = p2.x1 - p0.x0, pd = p0.z1 - p0.z0, pcx = (p0.x0 + p2.x1) / 2, pcz = (p0.z0 + p0.z1) / 2;
    box(pw, H, pd, pcx, y1 + H / 2, pcz, wallM);
    // finestra correguda de l'estudi (cara sud de P1, vistes a la terrassa i SE)
    box(2.9, 1.2, 0.08, (1.40 + 5.00) / 2, y1 + 1.7, p0.z1 + 0.05, glassM);
    box(0.6, 0.55, 0.08, (5.00 + 6.37) / 2, y1 + 1.85, p0.z1 + 0.05, glassM);   // bany 3
    box(1.0, 2.1, 0.1, 0.5, y1 + 1.05, p0.z1 + 0.05, doorM);                    // porta terrassa
    // coberta P1 amb vol i remat fosc
    box(pw + 0.6, 0.2, pd + 0.6, pcx, y1 + H + 0.1, pcz, fasciaM);
    box(pw + 0.35, 0.06, pd + 0.35, pcx, y1 + H + 0.23, pcz, roofTopM);

    // ---- zona gimnàs (estora + 2 aparells esquemàtics) + 2 gandules ----
    box(3.0, 0.06, 2.0, -6.5, y1 + 0.07, -6.5, matM);
    box(0.5, 1.15, 1.3, -7.3, y1 + 0.62, -6.5, frameM);
    box(1.1, 0.55, 0.45, -5.8, y1 + 0.32, -6.9, frameM);
    for (const gx of [3.6, 5.4]) {
      box(0.7, 0.14, 1.9, gx, y1 + 0.2, 1.8, new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.7 }));
      const back = box(0.7, 0.75, 0.1, gx, y1 + 0.55, 0.95, new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.7 }));
      back.rotation.x = -0.5;
    }
  }

  // ---- porxo de PB: NOMÉS tarima (el sostre és el voladís) ----
  const px = ROOMS3_PB.find(r => r.id === 'porxo');
  box(px.x1 - px.x0, 0.07, px.z1 - px.z0, (px.x0 + px.x1) / 2, y0 + 0.185, (px.z0 + px.z1) / 2, deckM);

  // ---- etiquetes de m² (PB + P1 + terrassa) ----
  if (S.showRooms !== 'off') {
    const area = r => (r.x1 - r.x0) * (r.z1 - r.z0);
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
```

**NOTA del pla:** el parell de línies «substituïda a sota per claredat» del mur nord és un artefacte — en implementar, escriure DIRECTAMENT una sola caixa: `box(hw + 1.3, H, t, (hw - 1.3) / 2, y0 + H / 2, -hd, wallM)` (mur nord de x=−1.3 a x=+9.3, centre a (−1.3+9.3)/2 = 4.0 → `(hw-1.3)/2` = 4.0 ✓).

- [ ] **Step 2: Verificar que compila**

Run: `npx vitest run tests/tercer.test.js && npm run build`
Expected: tests PASS + build ✓ (el render no s'executa als tests — geometria pura separada del DOM).

- [ ] **Step 3: Commit**

```bash
git add src/proposta/tercer/casa3.js
git commit -m "feat: render del Tercer dibuix (L 2 plantes, terrassa solarium, voladis sud)"
```

---

### Task 3: Integració al commutador de 4 versions

**Files:**
- Modify: `src/versions.js` (VALID/PRESETS/APPLY/saved)
- Modify: `index.html` (4t botó)
- Modify: `src/main.js:34-51` (rebuild)
- Modify: `src/proposta/render.js` (gate de buildProposta: primer → primer|tercer)
- Modify: `src/ui.js` (GROUPS ver, updatePanelVersion, updateNormativaHUD)

**Interfaces:**
- Consumes: `buildTercerHouse/clearTercerHouse`, `tercerFootprints`, `tercerOutlineScene` (Task 1-2); `applyPrimerTerrain` (existent).
- Produces: versió `'tercer'` funcional a tota l'app.

- [ ] **Step 1: versions.js** — afegir:

```js
export const TERCER_PRESET = {
  // «Tercer dibuix» (Marc, 2026-07-12): el Primer a 2 plantes — mateixos
  // nivells/rampa/posició; garatge INTEGRAT a PB (ocupació fora de norma,
  // decisió explícita — el HUD ho mostra honestament)
  ...PRIMER_PRESET, plantas: 2
};
```

i actualitzar: `PRESETS = { primer: PRIMER_PRESET, segon: SEGON_PRESET, tercer: TERCER_PRESET }`, `APPLY = { primer: applyPrimerTerrain, segon: applySegonTerrain, tercer: applyPrimerTerrain, solar: resetDEM }`, `VALID = ['solar', 'primer', 'segon', 'tercer']`, `saved = { solar: null, primer: null, segon: null, tercer: null }`.

- [ ] **Step 2: index.html** — després del botó segon:

```html
        <button data-v="tercer">Tercer dibuix</button>
```

- [ ] **Step 3: main.js** — importar i cablejar:

```js
import { buildTercerHouse, clearTercerHouse } from './proposta/tercer/casa3.js';
```

i a `rebuild()`:

```js
  const v = currentVersion();
  if (v === 'primer') { clearHouse(scene); clearSegonHouse(scene); clearTercerHouse(scene); buildPlanHouse(scene); }
  else if (v === 'segon') { clearHouse(scene); clearPlanHouse(scene); clearTercerHouse(scene); buildSegonHouse(scene); }
  else if (v === 'tercer') { clearHouse(scene); clearPlanHouse(scene); clearSegonHouse(scene); buildTercerHouse(scene); }
  else { clearPlanHouse(scene); clearSegonHouse(scene); clearTercerHouse(scene); buildHouse(scene); }
```

- [ ] **Step 4: render.js** — el gate de `buildProposta` (rampa/plataforma/murs del Primer) passa d'`=== 'primer'` a `['primer','tercer'].includes(currentVersion())` (llegir el fitxer i aplicar al punt exacte del early-return/clear).

- [ ] **Step 5: ui.js** — (a) import de casa3; (b) GROUPS: als dos grups `ver: 'primer'` posar `ver: 'primer tercer'` i títols «(1r/3r dibuix)»; (c) `updatePanelVersion`:

```js
    g.style.display = (g.dataset.ver === 'all' || g.dataset.ver.split(' ').includes(v)) ? '' : 'none';
```

(d) branca `tercer` a `updateNormativaHUD` ABANS de la de `primer`:

```js
  if (currentVersion() === 'tercer') {
    // 2 plantes amb garatge DINS del volum: ocupació fora de norma per
    // decisió explícita de Marc (2026-07-12) — es mostra honestament.
    const okC = 'var(--ok)', bad = 'var(--cut)';
    const fp = tercerFootprints();
    const oc = ocupacioDesglossada({ tancat: fp.tancat, porxo: fp.voladis, garatge: 0 });
    const o = document.getElementById('ocupTxt');
    o.textContent = `${Math.round(oc.total)} m² (${Math.round(oc.tancat)}+${Math.round(oc.porxo50)}+0) · ${oc.pct.toFixed(0)}%`;
    o.style.color = oc.dins ? okC : bad;
    o.title = 'tancat 100% (garatge i traster inclosos) + voladís 50% — supera el màxim: iterar amb l\'arquitecte';
    const e = document.getElementById('edifTxt');
    const sostre = fp.tancat + fp.p1;
    e.textContent = Math.round(sostre) + ' m² (2 pl.)';
    e.style.color = sostre <= NORM.edifMax + 0.5 ? okC : bad;
    const dins = geo.ENV.length >= 3 && tercerOutlineScene().every(p => inPoly(geo.ENV, p.x, p.z));
    const v = document.getElementById('envTxt');
    v.textContent = dins ? '✓ dins' : '⚠ fora'; v.style.color = dins ? okC : bad;
    return;
  }
```

- [ ] **Step 6: Verificar**

Run: `npm test && npm run build`
Expected: 35/35 tests PASS (29 + 6 nous), build ✓.

- [ ] **Step 7: Commit**

```bash
git add src/versions.js index.html src/main.js src/proposta/render.js src/ui.js
git commit -m "feat: Tercer dibuix com a 4a versio commutable (HUD honest, terreny del Primer)"
```

---

### Task 4: Verificació visual, docs i deploy

**Files:**
- Modify: `CLAUDE.md` (secció 3: afegir el Tercer dibuix)

- [ ] **Step 1:** `npm run dev` + Playwright: obrir, clicar «Tercer dibuix», captura general (`captura-tercer-dibuix.png`) i detall del voladís/terrassa (`tercer-voladis.png`); comprovar 0 errors de consola i HUD = `214 m² (191+23+0) · 26%` vermell / `215 m² (2 pl.)` verd / `⚠ fora`.
- [ ] **Step 2:** Actualitzar `CLAUDE.md` §3 amb el resum del Tercer dibuix (4 versions ara) i marcar-ho al roadmap.
- [ ] **Step 3:** Commit + push a `main` (el hook pre-push ha de passar) i, en acabat, comprovar amb `curl` que https://mi-solar-beta.vercel.app conté «Tercer dibuix».

```bash
git add CLAUDE.md captura-tercer-dibuix.png tercer-voladis.png
git commit -m "feat: Tercer dibuix - 2 plantes, garatge integrat i voladis-porxo (docs+captures)"
git push origin main
```

(Nota: les captures PNG queden fora del repo si Marc ho prefereix — NO esborrar-les mai; deixar-les untracked com fins ara i treure-les del `git add` si no es volen versionar.)

## Self-Review

- **Spec coverage:** §2 terreny→reutilització (Task 3 Step 4 + APPLY); §3 programa/geometria→Task 1-2; §4 HUD→Task 3 Step 5; §5 integració→Task 3; §6 tests→Task 1. ✓
- **Placeholders:** cap TBD; l'única nota («substituïda a sota») està resolta amb la línia exacta. ✓
- **Consistència de noms:** `tercerFootprints/{tancat,voladis,p1}`, `tercerOutlineScene`, `buildTercerHouse/clearTercerHouse`, `TERCER_PRESET` — usats idènticament a Tasks 1/2/3. ✓
