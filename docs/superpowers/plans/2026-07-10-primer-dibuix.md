# «Primer dibuix» Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Afegir al visor una segona versió commutable («Primer dibuix»): casa d'1 planta a cota 151 amb el programa de Marc, rampa de cotxe pel costat «Oest» legal (MUR), murs de contenció ≤ 2,5 m abancalats, més les millores de base (NORM PGOU 2025, DEM amb IDW local).

**Architecture:** Els objectes nous de la proposta viuen a `src/proposta/` (geometria pura separada del render Three.js, per poder testejar-la amb vitest). El terreny de la proposta s'estampa programàticament al DEM existent (`geo.DEM.h`), de manera que `computeVolumes()` i l'esculpit segueixen funcionant sense canvis. Un commutador a la topbar desa/restaura l'estat complet (snapshot de `S` + còpia del DEM) per versió.

**Tech Stack:** Vite 5 + Three.js 0.160 (existent) · vitest (nou, devDependency, només per a mòduls de geometria).

## Global Constraints

- Spec: `docs/superpowers/specs/2026-07-10-primer-dibuix-design.md` — mana sobre aquest pla.
- **Mai inventar valors legals**: NORM només amb els valors de la taula PGOU 2025 de Marc (ocupació màx **164,11 m²**, sostre **0,30 → 246,17 m²st**, espai lliure 287,20 m²).
- Còmput d'ocupació de la proposta: **tancat 100% · porxo 50% · garatge obert 0%**, desglossament sempre visible.
- **Costat de la rampa = segment C→A** de `TOPO_BOUNDARY` (C = últim punt, A = punt 0). MAI el costat A→B. Cantó C a cota ~148,74 (hi ha punt topogràfic al vèrtex).
- Cap mur > **2,5 m**; si el desnivell ho demana → 2 murs esglaonats amb banqueta ≥ 1,5 m.
- Pendent rampa per defecte **12%** (editable 8–18%).
- Noms de versió exactes a la UI: **«El meu solar»** i **«Primer dibuix»**.
- UI en espanyol/català, estètica actual (teal/ambre/roig/blau). Mòbil operatiu.
- Treballar a la branca `primer-dibuix`. Commits freqüents.
- Convenció d'eixos escena: E = +x, O = −x, N = −z, S = +z. Cotes absolutes (~146–155).

---

### Task 0: Consolidar main, crear branca i infra de tests

**Files:**
- Modify: `package.json` (script test + devDependency vitest)
- Create: `tests/smoke.test.js`

**Interfaces:**
- Produces: branca `primer-dibuix` activa; `npm test` funcional (vitest).

- [ ] **Step 1: Commitejar a `main` la feina pendent del topogràfic** (ja verificada en sessió anterior: build net + render OK)

```bash
cd /c/mi-solar
git add CLAUDE.md src/parcela.js src/state.js src/terrain.js src/ui.js src/topo.js T-2631.dwg
git commit -m "Topografic T-2631 real: limit de parcela + DEM sembrat amb 94 punts (extret del DWG)

Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>"
```

- [ ] **Step 2: Crear la branca**

```bash
git checkout -b primer-dibuix
```

- [ ] **Step 3: Instal·lar vitest i afegir script**

```bash
npm install -D vitest
```

A `package.json`, dins `"scripts"`, afegir: `"test": "vitest run"`.

- [ ] **Step 4: Smoke test** — crear `tests/smoke.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { TOPO_BOUNDARY, TOPO_POINTS } from '../src/topo.js';

describe('dades topogràfiques', () => {
  it('límit i punts carregats', () => {
    expect(TOPO_BOUNDARY.length).toBeGreaterThanOrEqual(18);
    expect(TOPO_POINTS.length).toBe(94);
  });
  it('el cantó C (rampa) té el punt real 148,74 al vèrtex', () => {
    const C = TOPO_BOUNDARY[TOPO_BOUNDARY.length - 1];
    const near = TOPO_POINTS.map(p => ({ h: p.h, d: Math.hypot(p.x - C.x, p.z - C.z) }))
      .sort((a, b) => a.d - b.d)[0];
    expect(near.d).toBeLessThan(0.3);
    expect(near.h).toBeCloseTo(148.74, 1);
  });
});
```

- [ ] **Step 5: Executar** — Run: `npm test` · Expected: 2 passed.

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json tests/smoke.test.js
git commit -m "test: vitest + smoke de dades topografiques"
```

---

### Task 1: NORM segons PGOU 2025 + rètols de la UI

**Files:**
- Modify: `src/state.js:29-35` (bloc NORM)
- Modify: `src/ui.js:107-112` (card2 normativa)
- Modify: `index.html:14` (subtítol topbar) i `index.html:33` (label HUD)
- Test: `tests/norm.test.js`

**Interfaces:**
- Produces: `NORM = { areaSolar: 820.56, ocupPct: 20, ocupMax: 164.11, edifRatio: 0.30, edifMax: 246.17, espaiLliure: 287.20 }` — Task 9 en depèn.

- [ ] **Step 1: Test que falla** — `tests/norm.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { NORM } from '../src/state.js';

describe('NORM (taula PGOU marc 2025 sobre 820,56 m2)', () => {
  it('valors oficials', () => {
    expect(NORM.areaSolar).toBe(820.56);
    expect(NORM.ocupMax).toBe(164.11);
    expect(NORM.edifRatio).toBe(0.30);
    expect(NORM.edifMax).toBe(246.17);
    expect(NORM.espaiLliure).toBe(287.20);
  });
});
```

Run: `npm test` · Expected: FAIL (NORM té 821.09 / 0.25 / 205.25).

- [ ] **Step 2: Implementar** — a `src/state.js` substituir el bloc `NORM` per:

```js
// Normativa urbanística clau 3D — taula PGOU març 2025 (aportada per Marc),
// recalculada sobre els 820,56 m² del topogràfic T-2631. NO tocar sense font.
export const NORM = {
  areaSolar: 820.56,
  ocupPct: 20,          // ocupació màxima (% de sòl)
  ocupMax: 164.11,      // 20% de 820,56
  edifRatio: 0.30,      // m² sostre / m² sòl (PGOU 2025; la fitxa antiga deia 0,25)
  edifMax: 246.17,      // 0,30 × 820,56
  espaiLliure: 287.20   // espai lliure agrupat mínim (35%)
};
```

- [ ] **Step 3: Rètols** — a `src/ui.js` card2, substituir les tres files de valors per:

```js
    <div class="pr"><span>Ocupació màx.</span><b>20% · 164,11 m²</b></div>
    <div class="pr"><span>Sostre màx. (0,30)</span><b>246,17 m²</b></div>
    <div class="pr"><span>Parcel·la mín.</span><b>600 m²</b></div>
```

A `index.html`: línia 14 → `821 m²` passa a `820,56 m²`; línia 33 → `Edificabilitat (màx 205 m²)` passa a `Sostre (màx 246 m²)`.

- [ ] **Step 4: Verificar** — Run: `npm test` (PASS) i `npm run build` (net).

- [ ] **Step 5: Commit**

```bash
git add src/state.js src/ui.js index.html tests/norm.test.js
git commit -m "feat: NORM segons taula PGOU 2025 (ocupacio 164,11 - sostre 0,30/246,17)"
```

---

### Task 2: Interpolació IDW local (fidelitat del DEM)

**Files:**
- Create: `src/interp.js`
- Modify: `src/terrain.js:14-41` (seedPoints/buildDEM)
- Test: `tests/interp.test.js`

**Interfaces:**
- Produces: `idwLocal(points, x, z, k = 10) -> number` amb `points = [{x, z, h}]`. Tasks 5 i 6 la reutilitzen via `baseHeightAt` (sense canvis d'API).

- [ ] **Step 1: Test que falla** — `tests/interp.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { idwLocal } from '../src/interp.js';
import { TOPO_POINTS, TOPO_BOUNDARY } from '../src/topo.js';

describe('idwLocal', () => {
  it('clava un punt exacte (cantó C = 148,74)', () => {
    const C = TOPO_BOUNDARY[TOPO_BOUNDARY.length - 1];
    expect(idwLocal(TOPO_POINTS, C.x, C.z)).toBeCloseTo(148.74, 1);
  });
  it('no suavitza cap a valors llunyans (cantó B ~146,6)', () => {
    const B = TOPO_BOUNDARY[1];
    const h = idwLocal(TOPO_POINTS, B.x, B.z);
    expect(h).toBeGreaterThan(146.3);
    expect(h).toBeLessThan(147.1);
  });
});
```

Run: `npm test` · Expected: FAIL (mòdul inexistent).

- [ ] **Step 2: Implementar** — `src/interp.js`:

```js
// IDW LOCAL (k veïns més propers): fidel als punts del topogràfic.
// La IDW global suavitzava fins a ~0,8 m a mitja pendent (error conegut).
export function idwLocal(points, x, z, k = 10) {
  const s = points
    .map(p => ({ h: p.h, d2: (p.x - x) ** 2 + (p.z - z) ** 2 }))
    .sort((a, b) => a.d2 - b.d2)
    .slice(0, k);
  let num = 0, den = 0;
  for (const c of s) { const w = 1 / (c.d2 + 0.25); num += w * c.h; den += w; }
  return num / den;
}
```

A `src/terrain.js`: importar `idwLocal` i dins `buildDEM()` substituir el bucle IDW intern per `h[j * nx + i] = idwLocal(cps, x, z);` (eliminant el càlcul num/den inline).

- [ ] **Step 3: Verificar** — Run: `npm test` (PASS) + `npm run build` (net).

- [ ] **Step 4: Commit**

```bash
git add src/interp.js src/terrain.js tests/interp.test.js
git commit -m "feat: DEM amb IDW local (10 veins) - corregeix suavitzat del terreny"
```

---

### Task 3: Sistema de versions + commutador a la topbar

**Files:**
- Create: `src/versions.js`
- Modify: `src/state.js` (DEFAULTS: flags nous)
- Modify: `src/main.js` (switchVersion + arrencada)
- Modify: `index.html:12-15` (switcher) · `src/style.css` (estil `.verseg`)

**Interfaces:**
- Consumes: `geo.DEM.h` (Float32Array), `S`, `DEFAULTS`.
- Produces (Task 7/8/9 en depenen):
  - `currentVersion() -> 'solar' | 'primer'`
  - `switchVersion(v, { rebuild }) -> void` (desa snapshot+DEM de l'actual, restaura/inicialitza la destinació, persisteix a localStorage `mi-solar-version`)
  - `PRIMER_PRESET` (objecte d'overrides sobre DEFAULTS)
  - Flags nous a `DEFAULTS`: `padOn: true`, `rampaOn: false`, `rampaPend: 12`, `rampaAmple: 3.2`, `showRoof: true`, `showRooms: true`

- [ ] **Step 1: Afegir flags a `DEFAULTS`** (`src/state.js`, al final de l'objecte):

```js
  // Versió «Primer dibuix» (proposta 1 planta + rampa)
  padOn: true,          // explanada rectangular clàssica (versió solar)
  rampaOn: false,       // rampa del costat «Oest» (MUR)
  rampaPend: 12,        // % pendent
  rampaAmple: 3.2,      // m d'amplada
  showRoof: true,       // coberta de la casa-pla visible
  showRooms: true,      // etiquetes d'habitacions
```

- [ ] **Step 2: Crear `src/versions.js`:**

```js
// Dues versions commutables del projecte. Cada versió guarda un snapshot
// complet de S + una còpia del DEM esculpit, i es restauren en canviar.
import { S, DEFAULTS, geo } from './state.js';
import { applyPrimerTerrain } from './proposta/terreny.js';
import { resetDEM } from './terrain.js';

export const PRIMER_PRESET = {
  cota: 151, padOn: false, rampaOn: true, rampaPend: 12, rampaAmple: 3.2,
  plantas: 1, pool: 'on', poolW: 5, poolD: 4, poolX: -5, poolZ: 7,
  posX: 1.5, posZ: -1.5, showRoof: true, showRooms: true
};

const KEY = 'mi-solar-version';
let cur = localStorage.getItem(KEY) === 'primer' ? 'primer' : 'solar';
const saved = { solar: null, primer: null };

export function currentVersion() { return cur; }

export function initVersion() {   // aplicar la versió persistida a l'arrencada
  if (cur === 'primer') { Object.assign(S, DEFAULTS, PRIMER_PRESET); applyPrimerTerrain(); }
}

export function switchVersion(v, { rebuild }) {
  if (v === cur) return;
  saved[cur] = { snap: { ...S }, dem: geo.DEM.h.slice() };
  cur = v; localStorage.setItem(KEY, v);
  if (saved[v]) { Object.assign(S, saved[v].snap); geo.DEM.h.set(saved[v].dem); }
  else if (v === 'primer') { Object.assign(S, DEFAULTS, PRIMER_PRESET); applyPrimerTerrain(); }
  else { Object.assign(S, DEFAULTS); resetDEM(); }
  rebuild();
}
```

*(Nota: `applyPrimerTerrain` encara no existeix — fins a Task 5, crear un stub `src/proposta/terreny.js` amb `export function applyPrimerTerrain() {}` i un comentari `// Task 5 l'implementa`.)*

- [ ] **Step 3: Switcher a `index.html`** — dins `.tools`, ABANS del botó PNG:

```html
      <div class="verseg" id="verSeg">
        <button data-v="solar" class="on">El meu solar</button>
        <button data-v="primer">Primer dibuix</button>
      </div>
```

A `src/style.css` (al costat dels estils de `.iconbtn`):

```css
.verseg{display:flex;border:1px solid var(--line,#2a3138);border-radius:9px;overflow:hidden}
.verseg button{background:transparent;color:var(--muted,#9aa4ad);border:0;padding:7px 11px;
  font:inherit;font-size:11.5px;letter-spacing:.04em;cursor:pointer}
.verseg button.on{background:var(--teal,#33d6be);color:#0c1114;font-weight:700}
@media (max-width:560px){.verseg button{padding:6px 7px;font-size:10.5px}}
```

- [ ] **Step 4: Cablatge a `src/main.js`** — després d'`initPanel(...)`:

```js
import { initVersion, switchVersion, currentVersion } from './versions.js';
// (initVersion() es crida just DESPRÉS de buildPlot()+buildDEM() i ABANS d'initScene)
document.querySelectorAll('#verSeg button').forEach(b => b.addEventListener('click', () => {
  switchVersion(b.dataset.v, { rebuild });
  syncControls();
  document.querySelectorAll('#verSeg button').forEach(x => x.classList.toggle('on', x.dataset.v === currentVersion()));
}));
// marcar el botó actiu segons la versió persistida:
document.querySelectorAll('#verSeg button').forEach(x => x.classList.toggle('on', x.dataset.v === currentVersion()));
```

- [ ] **Step 5: Verificar en navegador** — `npm run dev`, obrir, commutar les dues versions: de moment «Primer dibuix» només canvia cota a 151 i amaga res encara (padOn no té efecte fins Task 7). Sense errors de consola. `npm test` PASS.

- [ ] **Step 6: Commit**

```bash
git add src/versions.js src/state.js src/main.js src/proposta/terreny.js index.html src/style.css
git commit -m "feat: commutador de versions El meu solar / Primer dibuix"
```

---

### Task 4: Geometria de la rampa (pura)

**Files:**
- Create: `src/proposta/rampa.js`
- Test: `tests/rampa.test.js`

**Interfaces:**
- Consumes: `TOPO_BOUNDARY` (topo.js), `S.rampaPend`, `S.rampaAmple`, `S.cota` (state.js), `baseHeightAt` (terrain.js).
- Produces (Tasks 5, 6, 7 en depenen):
  - `rampAxis() -> { P0: {x,z}, u: {x,z}, n: {x,z}, sMax: number }` — eix pel costat C→A, `P0` al cantó C inset `S.rampaAmple/2 + 0.3` cap a dins, `u` unitari C→A, `n` unitari cap a l'interior, `sMax = 32`.
  - `rampH0() -> number` — cota d'inici = `baseHeightAt(P0.x, P0.z)` (~148,7; MAI hardcodejar).
  - `rampProfile(s) -> number` — `min(S.cota, rampH0() + S.rampaPend/100 * s)`.
  - `rampHeightAt(x, z) -> number | null` — cota de la rampa si (x,z) és dins la franja, sinó null.
  - `rampLandingS() -> number` — s on s'assoleix `S.cota`.

- [ ] **Step 1: Tests que fallen** — `tests/rampa.test.js`:

```js
import { describe, it, expect, beforeAll } from 'vitest';
import { buildPlot } from '../src/parcela.js';
import { buildDEM } from '../src/terrain.js';
import { S, DEFAULTS } from '../src/state.js';
import { rampAxis, rampH0, rampProfile, rampHeightAt, rampLandingS } from '../src/proposta/rampa.js';
import { TOPO_BOUNDARY } from '../src/topo.js';

beforeAll(() => { buildPlot(); buildDEM(); Object.assign(S, DEFAULTS, { cota: 151, rampaPend: 12, rampaAmple: 3.2 }); });

describe('rampa costat Oest (C→A)', () => {
  it('eix ancorat al costat C→A, no al A→B', () => {
    const C = TOPO_BOUNDARY[TOPO_BOUNDARY.length - 1], A = TOPO_BOUNDARY[0];
    const { P0, u } = rampAxis();
    expect(Math.hypot(P0.x - C.x, P0.z - C.z)).toBeLessThan(4);   // arrenca vora C
    const L = Math.hypot(A.x - C.x, A.z - C.z);
    expect(u.x).toBeCloseTo((A.x - C.x) / L, 2);
    expect(u.z).toBeCloseTo((A.z - C.z) / L, 2);
  });
  it('cota inicial real ~148,7 (del terreny, no hardcode)', () => {
    expect(rampH0()).toBeGreaterThan(148.3);
    expect(rampH0()).toBeLessThan(149.3);
  });
  it('perfil al 12%: puja i satura a S.cota', () => {
    expect(rampProfile(10) - rampProfile(0)).toBeCloseTo(1.2, 2);
    expect(rampProfile(rampLandingS() + 5)).toBe(151);
  });
  it('rampHeightAt: dins de la franja retorna cota, fora null', () => {
    const { P0, u, n } = rampAxis();
    const dins = { x: P0.x + u.x * 5, z: P0.z + u.z * 5 };
    const fora = { x: P0.x + u.x * 5 + n.x * 6, z: P0.z + u.z * 5 + n.z * 6 };
    expect(rampHeightAt(dins.x, dins.z)).toBeCloseTo(rampProfile(5), 5);
    expect(rampHeightAt(fora.x, fora.z)).toBeNull();
  });
});
```

Run: `npm test` · Expected: FAIL (mòdul inexistent).

- [ ] **Step 2: Implementar** — `src/proposta/rampa.js`:

```js
// Rampa de cotxe pel costat «Oest» legal (MUR, segment C→A de TOPO_BOUNDARY).
// ATENCIÓ: C = ÚLTIM punt del polígon, A = punt 0. El costat A→B és l'altre
// (TANCA) i NO és el de la rampa (error ja comès una vegada — vegeu spec §3).
import { S } from '../state.js';
import { TOPO_BOUNDARY } from '../topo.js';
import { baseHeightAt } from '../terrain.js';

export function rampAxis() {
  const A = TOPO_BOUNDARY[0], C = TOPO_BOUNDARY[TOPO_BOUNDARY.length - 1];
  const L = Math.hypot(A.x - C.x, A.z - C.z);
  const u = { x: (A.x - C.x) / L, z: (A.z - C.z) / L };
  let n = { x: -u.z, z: u.x };
  const mx = (A.x + C.x) / 2, mz = (A.z + C.z) / 2;            // normal cap a dins
  if (n.x * (0 - mx) + n.z * (0 - mz) < 0) n = { x: -n.x, z: -n.z };
  const inset = S.rampaAmple / 2 + 0.3;
  const P0 = { x: C.x + u.x * 0.5 + n.x * inset, z: C.z + u.z * 0.5 + n.z * inset };
  return { P0, u, n, sMax: 32 };
}

export function rampH0() { const { P0 } = rampAxis(); return baseHeightAt(P0.x, P0.z); }
export function rampProfile(s) { return Math.min(S.cota, rampH0() + (S.rampaPend / 100) * s); }
export function rampLandingS() { return (S.cota - rampH0()) / (S.rampaPend / 100); }

export function rampHeightAt(x, z) {
  const { P0, u, n, sMax } = rampAxis();
  const dx = x - P0.x, dz = z - P0.z;
  const s = dx * u.x + dz * u.z, t = dx * n.x + dz * n.z;
  if (s < 0 || s > sMax || Math.abs(t) > S.rampaAmple / 2) return null;
  return rampProfile(s);
}
```

- [ ] **Step 3: Verificar** — Run: `npm test` · Expected: PASS (tots).

- [ ] **Step 4: Commit**

```bash
git add src/proposta/rampa.js tests/rampa.test.js
git commit -m "feat: geometria de la rampa (12% pel costat Oest/MUR, cota inicial real)"
```

---

### Task 5: Plataforma 151 (zona groga) i estampat del terreny

**Files:**
- Create: `src/proposta/plataforma.js`
- Modify: `src/proposta/terreny.js` (substituir l'stub)
- Test: `tests/plataforma.test.js`

**Interfaces:**
- Consumes: `rampHeightAt` (Task 4), `geo.DEM`, `S.cota`, `inPoly` (parcela.js).
- Produces (Tasks 6, 7, 8 en depenen):
  - `PLAT_POLY: [{x,z}]` — polígon zona groga (coords escena).
  - `inPlataforma(x, z) -> boolean`
  - `applyPrimerTerrain() -> void` — reseteja el DEM i estampa: franja rampa → perfil rampa; plataforma → `S.cota`; banda de transició 2 m → mescla lineal amb el natural.
  - `finalPrimerHeight(x, z) -> number` — la mateixa lògica puntual (rampa ?? plataforma ?? natural), usada per murs i tests.

- [ ] **Step 1: Tests que fallen** — `tests/plataforma.test.js`:

```js
import { describe, it, expect, beforeAll } from 'vitest';
import { buildPlot, inPlot } from '../src/parcela.js';
import { buildDEM, heightAt, baseHeightAt } from '../src/terrain.js';
import { S, DEFAULTS, geo } from '../src/state.js';
import { PLAT_POLY, inPlataforma, applyPrimerTerrain } from '../src/proposta/plataforma.js';

beforeAll(() => { buildPlot(); buildDEM(); Object.assign(S, DEFAULTS, { cota: 151, rampaOn: true, rampaPend: 12, rampaAmple: 3.2 }); });

describe('plataforma 151', () => {
  it('tots els vèrtexs del polígon cauen dins la parcel·la', () => {
    for (const p of PLAT_POLY) expect(inPlot(p.x, p.z), `vèrtex ${JSON.stringify(p)}`).toBe(true);
  });
  it('el centre de la plataforma queda a 151 després d’estampar', () => {
    applyPrimerTerrain();
    expect(heightAt(2, -2)).toBeCloseTo(151, 1);
  });
  it('fora de plataforma i rampa el terreny queda natural', () => {
    applyPrimerTerrain();
    const x = -8, z = 14;              // jardí SE baix, fora del polígon
    expect(inPlataforma(x, z)).toBe(false);
    expect(Math.abs(heightAt(x, z) - baseHeightAt(x, z))).toBeLessThan(0.35);
  });
});
```

Run: `npm test` · Expected: FAIL.

- [ ] **Step 2: Implementar `src/proposta/plataforma.js`:**

```js
// Zona groga de l'esbós de l'arquitecte: plataforma a S.cota (151) al
// centre-est de la parcel·la. Polígon digitalitzat aproximat — iterable
// visualment amb Marc; els vèrtexs han de caure DINS de la parcel·la.
import { inPoly } from '../parcela.js';

export const PLAT_POLY = [
  { x: -12.5, z: -13.0 }, { x: 14.0, z: -16.0 }, { x: 19.5, z: -5.0 },
  { x: 13.0, z: 8.0 }, { x: 1.0, z: 11.0 }, { x: -9.0, z: 7.0 }, { x: -13.5, z: -4.0 }
];

export function inPlataforma(x, z) { return inPoly(PLAT_POLY, x, z); }
```

*(Si algun test de vèrtexs falla, moure el vèrtex cap al centroide fins que `inPlot` doni true — comprovar amb `node -e` puntual, no a ull.)*

- [ ] **Step 3: Implementar `src/proposta/terreny.js`** (substitueix l'stub de Task 3):

```js
// Estampat del terreny de la proposta al DEM: rampa > plataforma > natural,
// amb banda de transició. En estampar al DEM, computeVolumes() i el pincell
// segueixen funcionant sense canvis.
import { S, geo } from '../state.js';
import { baseHeightAt, resetDEM } from '../terrain.js';
import { rampHeightAt } from './rampa.js';
import { inPlataforma, PLAT_POLY } from './plataforma.js';

const BLEND = 2.0;   // m de transició plataforma→natural

function distToPoly(poly, x, z) {
  let best = 1e9;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j], b = poly[i];
    const ex = b.x - a.x, ez = b.z - a.z, L2 = ex * ex + ez * ez || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / L2));
    best = Math.min(best, Math.hypot(x - (a.x + t * ex), z - (a.z + t * ez)));
  }
  return best;
}

export function finalPrimerHeight(x, z) {
  const r = S.rampaOn ? rampHeightAt(x, z) : null;
  if (r !== null) return r;
  const nat = baseHeightAt(x, z);
  if (inPlataforma(x, z)) return S.cota;
  const d = distToPoly(PLAT_POLY, x, z);
  if (d < BLEND) return S.cota + (nat - S.cota) * (d / BLEND);
  return nat;
}

export function applyPrimerTerrain() {
  resetDEM();
  const D = geo.DEM;
  for (let j = 0; j < D.nz; j++) for (let i = 0; i < D.nx; i++) {
    const x = D.x0 + i * D.dx, z = D.z0 + j * D.dz;
    D.h[j * D.nx + i] = finalPrimerHeight(x, z);
  }
}
```

- [ ] **Step 4: Verificar** — Run: `npm test` · Expected: PASS. `npm run build` net.

- [ ] **Step 5: Commit**

```bash
git add src/proposta/plataforma.js src/proposta/terreny.js tests/plataforma.test.js
git commit -m "feat: plataforma 151 (zona groga) estampada al DEM amb rampa i transicions"
```

---

### Task 6: Murs de contenció ≤ 2,5 m amb abancalament

**Files:**
- Create: `src/proposta/murs.js`
- Modify: `src/proposta/terreny.js` (banqueta estampada al DEM)
- Test: `tests/murs.test.js`

**Interfaces:**
- Consumes: `finalPrimerHeight` (Task 5), `baseHeightAt`, `rampAxis`/`rampHeightAt` (Task 4).
- Produces (Task 7 en depèn):
  - `wallSpec(drop, maxH = 2.5, bench = 1.6) -> [{ h, setback }]` — PURA: desnivell → llista de murs. `drop ≤ maxH` → 1 mur `{h: drop, setback: 0}`; `maxH < drop ≤ 2*maxH` → 2 murs `{h: drop/2, setback: 0}` i `{h: drop/2, setback: bench}`.
  - `computeWallRuns() -> [{ x, z, ux, uz, len, walls: [{h, setback}] }]` — trams de mur mostrejats cada 1,0 m al llarg de: (a) les dues vores de la rampa, (b) el perímetre de `PLAT_POLY`; només on `baseHeightAt(fora) − final(dins) > 0.4`.

- [ ] **Step 1: Tests que fallen** — `tests/murs.test.js`:

```js
import { describe, it, expect, beforeAll } from 'vitest';
import { buildPlot } from '../src/parcela.js';
import { buildDEM } from '../src/terrain.js';
import { S, DEFAULTS } from '../src/state.js';
import { wallSpec, computeWallRuns } from '../src/proposta/murs.js';

describe('wallSpec (regla 2,5 m + banqueta)', () => {
  it('desnivell petit → 1 mur', () => {
    expect(wallSpec(1.8)).toEqual([{ h: 1.8, setback: 0 }]);
  });
  it('desnivell 3,8 → 2 murs de 1,9 amb banqueta', () => {
    expect(wallSpec(3.8)).toEqual([{ h: 1.9, setback: 0 }, { h: 1.9, setback: 1.6 }]);
  });
  it('mai cap mur > 2,5', () => {
    for (const d of [0.5, 2.5, 2.6, 4.0, 5.0]) {
      for (const w of wallSpec(d)) expect(w.h).toBeLessThanOrEqual(2.5);
    }
  });
});

describe('computeWallRuns (sobre el terreny real)', () => {
  beforeAll(() => { buildPlot(); buildDEM(); Object.assign(S, DEFAULTS, { cota: 151, rampaOn: true, rampaPend: 12, rampaAmple: 3.2 }); });
  it('hi ha murs (la trinxera de la rampa talla 1,2–3,8 m)', () => {
    const runs = computeWallRuns();
    expect(runs.length).toBeGreaterThan(0);
    for (const r of runs) for (const w of r.walls) expect(w.h).toBeLessThanOrEqual(2.5);
  });
});
```

Run: `npm test` · Expected: FAIL.

- [ ] **Step 2: Implementar** — `src/proposta/murs.js`:

```js
// Murs de contenció de la proposta. Regla de Marc: cap mur > 2,5 m; si el
// desnivell ho supera → 2 murs esglaonats amb banqueta enjardinada.
import { S } from '../state.js';
import { baseHeightAt } from '../terrain.js';
import { rampAxis } from './rampa.js';
import { PLAT_POLY } from './plataforma.js';
import { finalPrimerHeight } from './terreny.js';

export function wallSpec(drop, maxH = 2.5, bench = 1.6) {
  if (drop <= 0) return [];
  if (drop <= maxH) return [{ h: +drop.toFixed(2), setback: 0 }];
  const h = +(drop / 2).toFixed(2);          // el nostre màxim real és ~3,8 → h ≤ 1,9
  return [{ h, setback: 0 }, { h, setback: bench }];
}

// mostreja una polilínia [{x,z}] cada `step` m; on el natural (2 m enllà de
// la vora, cap a `out`) supera el final en > 0.4 m, emet un tram de mur.
function sampleEdge(pts, outSign, runs) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1];
    const L = Math.hypot(b.x - a.x, b.z - a.z); if (L < 0.01) continue;
    const ux = (b.x - a.x) / L, uz = (b.z - a.z) / L;
    const nx = -uz * outSign, nz = ux * outSign;
    for (let s = 0; s < L; s += 1.0) {
      const x = a.x + ux * s, z = a.z + uz * s;
      const drop = baseHeightAt(x + nx * 2, z + nz * 2) - finalPrimerHeight(x, z);
      if (drop > 0.4) runs.push({ x, z, ux, uz, len: Math.min(1.0, L - s), base: finalPrimerHeight(x, z), walls: wallSpec(drop), nx, nz });
    }
  }
}

export function computeWallRuns() {
  const runs = [];
  if (S.rampaOn) {
    const { P0, u, n, sMax } = rampAxis(), w = S.rampaAmple / 2;
    for (const side of [1, -1]) {
      const edge = [];
      for (let s = 0; s <= sMax; s += 1.0) edge.push({ x: P0.x + u.x * s + n.x * w * side, z: P0.z + u.z * s + n.z * w * side });
      sampleEdge(edge, side === 1 ? -1 : 1, runs);   // el "fora" és allunyant-se de l'eix
    }
  }
  const poly = [...PLAT_POLY, PLAT_POLY[0]];
  sampleEdge(poly, -1, runs);                        // CCW → fora és -1; si surt buit provar +1
  return runs;
}
```

*(El signe de "fora" del polígon depèn del sentit de PLAT_POLY: verificar amb el test — si `runs` de plataforma surt buit amb desmunt evident al fons, invertir el signe.)*

- [ ] **Step 3: Banqueta al DEM** — a `src/proposta/terreny.js`, dins `finalPrimerHeight`, just abans de `return nat;` final, afegir el tractament del talús exterior amb banqueta:

```js
  // banqueta d'abancalament: entre 0 i BENCH m enllà del final estampat,
  // on el desnivell supera 2,5, el DEM queda al nivell intermedi
  // (els murs 3D es dibuixen a sobre; Task 7)
```

Implementació: no cal — la banqueta la representa visualment el mesh del mur (Task 7) i el DEM ja fa transició via `BLEND`. **Decisió YAGNI: el DEM manté la transició de 2 m; els murs es dibuixen com a plans verticals.** (Deixar el comentari fora; no escriure codi mort.)

- [ ] **Step 4: Verificar** — Run: `npm test` · Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/proposta/murs.js tests/murs.test.js
git commit -m "feat: murs de contencio <=2,5 m amb abancalament (calcul sobre terreny real)"
```

---

### Task 7: Render de rampa + murs i integració al rebuild

**Files:**
- Create: `src/proposta/render.js`
- Modify: `src/parcela.js:15-17` (inPad respecta padOn) · `src/buildings.js:8` (buildPad surt si !padOn) · `src/main.js` (rebuild)

**Interfaces:**
- Consumes: `rampAxis`, `rampProfile`, `rampLandingS` (Task 4), `computeWallRuns` (Task 6), `currentVersion` (Task 3).
- Produces: `buildProposta(scene) -> void` (dibuixa/elimina rampa + murs; no fa res en versió solar).

- [ ] **Step 1: `inPad` amb padOn** — a `src/parcela.js`:

```js
export const inPad = (x, z) =>
  S.padOn &&
  Math.abs(x - S.posX) <= (S.fW + 2 * S.margen) / 2 &&
  Math.abs(z - S.posZ) <= (S.fD + 2 * S.margen) / 2;
```

A `src/buildings.js`, primera línia de `buildPad(scene)` després dels dispose: `if (!S.padOn) { pad = null; padEdge = null; return; }` (mantenint els dispose previs).

- [ ] **Step 2: `src/proposta/render.js`:**

```js
// Render Three.js de la proposta: llosa de rampa (formigó), vorades i murs.
import * as THREE from 'three';
import { S } from '../state.js';
import { rampAxis, rampProfile } from './rampa.js';
import { computeWallRuns } from './murs.js';

let group = null;
export function buildProposta(scene) {
  if (group) { scene.remove(group); group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); group = null; }
  if (!S.rampaOn) return;
  group = new THREE.Group();
  const conc = new THREE.MeshStandardMaterial({ color: 0xb7b3ab, roughness: 0.94 });
  const wallM = new THREE.MeshStandardMaterial({ color: 0x8f8a80, roughness: 0.9 });

  // llosa de la rampa: tira de quads seguint el perfil, 15 cm sobre el DEM estampat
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
  const slab = new THREE.Mesh(g, conc); slab.receiveShadow = true;
  slab.userData.kind = 'rampa'; group.add(slab);

  // murs: una caixa per tram (1 m) i mur de l'esglaonat
  for (const r of computeWallRuns()) {
    let off = 0;
    for (const wl of r.walls) {
      off += wl.setback;
      const bx = new THREE.Mesh(new THREE.BoxGeometry(r.len + 0.05, wl.h, 0.25), wallM);
      // el mur puja des del nivell final local (+ murs previs)
      const y0 = r.base + (off > 0 ? (r.walls[0].h) : 0);
      bx.position.set(r.x + r.ux * r.len / 2 + r.nx * off, y0 + wl.h / 2, r.z + r.uz * r.len / 2 + r.nz * off);
      bx.rotation.y = Math.atan2(-r.uz, r.ux);
      bx.castShadow = true; bx.receiveShadow = true;
      group.add(bx);
    }
  }
  scene.add(group);
}
```

- [ ] **Step 3: Integrar al rebuild** — `src/main.js`, dins `rebuild()` després de `buildPool(scene)`: `buildProposta(scene);` (importat de `./proposta/render.js`).

- [ ] **Step 4: Verificar en navegador** — `npm run dev` + Playwright/manual: commutar a «Primer dibuix» → es veu plataforma aplanada a 151, trinxera de rampa amb llosa gris pujant des del cantó C (est de l'escena), murs a les vores altes, i el HUD de terres mostra desmunt > 0. La versió «El meu solar» queda idèntica a abans (explanada rectangular visible). Captura de pantalla de les dues.

- [ ] **Step 5: Commit**

```bash
git add src/proposta/render.js src/parcela.js src/buildings.js src/main.js
git commit -m "feat: render de rampa i murs + integracio al rebuild per versio"
```

---

### Task 8: Casa d'1 planta data-driven (programa de Marc)

**Files:**
- Create: `src/proposta/casa1p.js`
- Modify: `src/main.js` (rebuild: casa per versió)
- Test: `tests/casa1p.test.js`

**Interfaces:**
- Consumes: `S.posX`, `S.posZ`, `S.cota`, `S.showRoof`, `S.showRooms`.
- Produces (Task 9 en depèn):
  - `ROOMS: [{ id, nom, x0, z0, x1, z1, tipus }]` amb `tipus ∈ 'int' | 'porxo' | 'garatge' | 'traster'` (coords locals casa; envolvent tancada 19,2 × 8,2 centrada a (0,0)).
  - `planAreas() -> { interior, porxo, garatge, traster }` (m² útils sumats per tipus).
  - `planFootprints() -> { tancat, porxo, garatge }` (m² de petjada: tancat = envolvent 19,2×8,2 + traster; porxo i garatge = els seus rectangles).
  - `planOutlineScene() -> [{x,z}]` — perímetre del volum tancat en coords d'escena (per al control dins/fora).
  - `buildPlanHouse(scene) -> void`.

- [ ] **Step 1: Tests que fallen** — `tests/casa1p.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { ROOMS, planAreas, planFootprints } from '../src/proposta/casa1p.js';

describe('casa 1 planta (programa Marc)', () => {
  it('suma interior ≈ 145 m² (±8 pel pas real)', () => {
    expect(Math.abs(planAreas().interior - 145)).toBeLessThanOrEqual(8);
  });
  it('exteriors: porxo 20, garatge 30, traster 8 (±1)', () => {
    const a = planAreas();
    expect(a.porxo).toBeCloseTo(20, 0);
    expect(a.garatge).toBeCloseTo(30, 0);
    expect(a.traster).toBeCloseTo(8, 0);
  });
  it('cap habitació degenerada i totes les del programa presents', () => {
    const noms = ROOMS.map(r => r.id);
    for (const id of ['suite', 'vestidor', 'bany-suite', 'bany-2', 'despatx', 'hab-1', 'hab-2',
      'cuina', 'menjador', 'rebost', 'safareig', 'instal', 'pas', 'porxo', 'garatge', 'traster'])
      expect(noms).toContain(id);
    for (const r of ROOMS) { expect(r.x1).toBeGreaterThan(r.x0); expect(r.z1).toBeGreaterThan(r.z0); }
  });
});
```

Run: `npm test` · Expected: FAIL.

- [ ] **Step 2: Implementar dades + render** — `src/proposta/casa1p.js`:

```js
// Casa d'1 planta segons el programa de Marc (2026-07-10). Coordenades LOCALS
// (m): x → est, z → sud; envolvent tancada 19,2 × 8,2 centrada a (0,0).
// Les àrees es calculen dels rectangles: les etiquetes mostren el m² REAL,
// per iterar la distribució amb Marc (el programa demana 145 m² interiors).
import * as THREE from 'three';
import { S } from '../state.js';

const R = (id, nom, x0, z0, x1, z1, tipus = 'int') => ({ id, nom, x0, z0, x1, z1, tipus });
export const ROOMS = [
  // fila nord (fons): z ∈ [−4.1, −0.4]
  R('suite',      'Suite',        -9.60, -4.10, -5.25, -0.40),
  R('vestidor',   'Vestidor',     -5.25, -4.10, -3.10, -0.40),
  R('bany-suite', 'Bany suite',   -3.10, -4.10, -1.50, -0.40),
  R('bany-2',     'Bany',         -1.50, -4.10, -0.15, -0.40),
  R('despatx',    'Despatx',      -0.15, -4.10,  3.10, -0.40),
  R('hab-1',      'Habitació 1',   3.10, -4.10,  6.35, -0.40),
  R('hab-2',      'Habitació 2',   6.35, -4.10,  9.60, -0.40),
  // passadís central
  R('pas',        'Rebedor + pas', -5.25, -0.40,  9.60,  0.80),
  // fila sud (dia): z ∈ [0.8, 4.1]
  R('safareig',   'Safareig',     -9.60,  0.80, -7.80,  4.10),
  R('instal',     'Instal·lacions', -7.80, 0.80, -6.60,  4.10),
  R('rebost',     'Rebost',       -6.60,  0.80, -5.40,  4.10),
  R('cuina',      'Cuina',        -5.40,  0.80, -0.85,  4.10),
  R('menjador',   'Menjador-sala', -0.85,  0.80,  9.60,  4.10),
  // racó SW interior (sota el pas, costat safareig): completa l'envolvent
  R('distr',      'Distribuïdor', -9.60, -0.40, -5.25,  0.80),
  // exteriors annexos
  R('garatge',    'Garatge obert', -9.60, -9.10, -3.60, -4.10, 'garatge'),
  R('traster',    'Traster',      -3.60, -8.10, -1.60, -4.10, 'traster'),
  R('porxo',      'Porxo',          2.00,  4.10,  7.00,  8.10, 'porxo')
];

const area = r => (r.x1 - r.x0) * (r.z1 - r.z0);
export function planAreas() {
  const a = { interior: 0, porxo: 0, garatge: 0, traster: 0 };
  for (const r of ROOMS) {
    if (r.tipus === 'int') a.interior += area(r); else a[r.tipus] += area(r);
  }
  return a;
}
export function planFootprints() {
  const a = planAreas();
  return { tancat: 19.2 * 8.2 + a.traster, porxo: a.porxo, garatge: a.garatge };
}
export function planOutlineScene() {
  const hw = 19.2 / 2, hd = 8.2 / 2;
  return [{ x: -hw, z: -hd }, { x: hw, z: -hd }, { x: hw, z: hd }, { x: -hw, z: hd }]
    .map(p => ({ x: p.x + S.posX, z: p.z + S.posZ }));
}

function label(text, x, y, z, group) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(10,14,16,0.72)'; ctx.fillRect(0, 0, 256, 64);
  ctx.fillStyle = '#e8edf0'; ctx.font = '600 22px system-ui'; ctx.textAlign = 'center';
  ctx.fillText(text, 128, 40);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
  sp.scale.set(3.6, 0.9, 1); sp.position.set(x, y, z); group.add(sp);
}

let houseG = null;
export function buildPlanHouse(scene) {
  if (houseG) { scene.remove(houseG); houseG.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) o.material.map.dispose(); if (o.material) o.material.dispose(); }); houseG = null; }
  houseG = new THREE.Group();
  const y0 = S.cota, H = S.altPlanta;
  const wallM = new THREE.MeshStandardMaterial({ color: 0xeae4da, roughness: 0.85 });
  const partM = new THREE.MeshStandardMaterial({ color: 0xd9d4ca, roughness: 0.9 });
  const roofM = new THREE.MeshStandardMaterial({ color: 0x59636e, roughness: 0.8 });
  const slabM = new THREE.MeshStandardMaterial({ color: 0xcfd4d6, roughness: 0.95 });
  const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; houseG.add(b); return b; };

  // solera contínua (envolvent + annexos)
  box(19.2 + 0.4, 0.15, 8.2 + 0.4, 0, y0 + 0.075, 0, slabM);
  for (const r of ROOMS.filter(r => r.tipus !== 'int')) box(r.x1 - r.x0, 0.15, r.z1 - r.z0, (r.x0 + r.x1) / 2, y0 + 0.075, (r.z0 + r.z1) / 2, slabM);

  // perímetre tancat (4 parets de 0,25) + envans interiors (0,10, alçats 2/3 per llegir l'interior)
  const hw = 9.6, hd = 4.1, t = 0.25;
  box(19.2, H, t, 0, y0 + H / 2, -hd, wallM); box(19.2, H, t, 0, y0 + H / 2, hd, wallM);
  box(t, H, 8.2, -hw, y0 + H / 2, 0, wallM); box(t, H, 8.2, hw, y0 + H / 2, 0, wallM);
  for (const r of ROOMS.filter(r => r.tipus === 'int')) {
    const ph = H * 0.66;
    box(r.x1 - r.x0, ph, 0.1, (r.x0 + r.x1) / 2, y0 + ph / 2, r.z0, partM);
    box(0.1, ph, r.z1 - r.z0, r.x0, y0 + ph / 2, (r.z0 + r.z1) / 2, partM);
  }
  // traster tancat (parets perimetrals baixes) + pilars porxo/garatge + cobertes
  const tr = ROOMS.find(r => r.id === 'traster');
  box(tr.x1 - tr.x0, 2.4, 0.15, (tr.x0 + tr.x1) / 2, y0 + 1.2, tr.z0, wallM);
  box(0.15, 2.4, tr.z1 - tr.z0, tr.x0, y0 + 1.2, (tr.z0 + tr.z1) / 2, wallM);
  box(0.15, 2.4, tr.z1 - tr.z0, tr.x1, y0 + 1.2, (tr.z0 + tr.z1) / 2, wallM);
  for (const id of ['porxo', 'garatge']) {
    const r = ROOMS.find(q => q.id === id);
    for (const [px, pz] of [[r.x0 + 0.2, r.z0 + 0.2], [r.x1 - 0.2, r.z0 + 0.2], [r.x0 + 0.2, r.z1 - 0.2], [r.x1 - 0.2, r.z1 - 0.2]])
      box(0.25, 2.7, 0.25, px, y0 + 1.35, pz, wallM);
    box(r.x1 - r.x0 + 0.3, 0.2, r.z1 - r.z0 + 0.3, (r.x0 + r.x1) / 2, y0 + 2.8, (r.z0 + r.z1) / 2, roofM);
  }
  if (S.showRoof) box(19.2 + 0.3, 0.25, 8.2 + 0.3, 0, y0 + H + 0.13, 0, roofM);

  // etiquetes amb m² reals
  if (S.showRooms) for (const r of ROOMS) {
    const m2 = ((r.x1 - r.x0) * (r.z1 - r.z0)).toFixed(1).replace('.', ',');
    label(`${r.nom} · ${m2} m²`, (r.x0 + r.x1) / 2, y0 + H + 0.9, (r.z0 + r.z1) / 2, houseG);
  }

  houseG.position.set(S.posX, 0, S.posZ);
  houseG.userData.kind = 'casa';
  scene.add(houseG);
}
export function getPlanHouse() { return houseG; }
```

- [ ] **Step 3: Rebuild per versió** — a `src/main.js`, dins `rebuild()`, substituir `buildHouse(scene);` per:

```js
  if (currentVersion() === 'primer') { buildHouse(null ?? scene && undefined); } // NO: vegeu sota
```

**Codi real** (el d'a dalt és el que NO s'ha de fer): `buildHouse` i `buildPlanHouse` es netegen a si mateixes, però cadascuna només neteja el seu grup. Per no deixar la casa antiga en canviar de versió, cal cridar les dues — la que no toca, en mode neteja:

```js
  import { buildPlanHouse } from './proposta/casa1p.js';
  // dins rebuild():
  if (currentVersion() === 'primer') { clearBoxHouse(scene); buildPlanHouse(scene); }
  else { clearPlanHouse(scene); buildHouse(scene); }
```

Afegir a `src/buildings.js` l'export `clearBoxHouse(scene)` (el bloc dispose que ja té `buildHouse` al principi, extret a funció) i a `casa1p.js` l'equivalent `clearPlanHouse(scene)`. El mateix patró per a `buildPad` (ja resolt amb `padOn` a Task 7) — la piscina és comuna i no es toca.

- [ ] **Step 4: Verificar** — `npm test` PASS. Navegador: a «Primer dibuix» es veu la casa d'1 planta amb envans i etiquetes de peça (m² reals), garatge obert al fons NW tocant l'arribada de la rampa, porxo al sud del menjador, piscina a la plataforma. `envTxt` (dins/fora) encara avalua la casa antiga — s'arregla a Task 9. Captura.

- [ ] **Step 5: Commit**

```bash
git add src/proposta/casa1p.js src/buildings.js src/main.js tests/casa1p.test.js
git commit -m "feat: casa 1 planta data-driven amb programa de Marc i etiquetes de peces"
```

---

### Task 9: Normativa desglossada (100/50/0) + panell per versió

**Files:**
- Create: `src/proposta/normativa.js`
- Modify: `src/ui.js` (updateNormativaHUD + grups nous + visibilitat per versió)
- Modify: `src/main.js` (passar versió al panell en commutar — ja es fa via `syncControls`)
- Test: `tests/normativa.test.js`

**Interfaces:**
- Consumes: `planFootprints`, `planOutlineScene` (Task 8), `NORM` (Task 1), `currentVersion` (Task 3).
- Produces: `ocupacioDesglossada(fp) -> { tancat, porxo50, garatge0, total, pct, dins }` amb `fp = { tancat, porxo, garatge }`; regla: tancat 100% + porxo 50% + garatge 0%.

- [ ] **Step 1: Test que falla** — `tests/normativa.test.js`:

```js
import { describe, it, expect } from 'vitest';
import { ocupacioDesglossada } from '../src/proposta/normativa.js';

describe('ocupació 100/50/0 (criteri Marc, pendent arquitecte)', () => {
  it('desglossament correcte', () => {
    const o = ocupacioDesglossada({ tancat: 160, porxo: 20, garatge: 30 });
    expect(o.total).toBeCloseTo(170, 5);        // 160 + 10 + 0
    expect(o.pct).toBeCloseTo(170 / 820.56 * 100, 3);
    expect(o.dins).toBe(false);                  // 170 > 164,11
  });
  it('el garatge obert no computa', () => {
    const a = ocupacioDesglossada({ tancat: 150, porxo: 0, garatge: 0 });
    const b = ocupacioDesglossada({ tancat: 150, porxo: 0, garatge: 99 });
    expect(a.total).toBe(b.total);
  });
});
```

Run: `npm test` · Expected: FAIL.

- [ ] **Step 2: Implementar** — `src/proposta/normativa.js`:

```js
// Còmput d'ocupació de la proposta — criteri de Marc (2026-07-10), PENDENT
// de contrastar amb l'arquitecte: tancat 100% · porxo 50% · garatge obert 0%.
import { NORM } from '../state.js';

export function ocupacioDesglossada({ tancat, porxo, garatge }) {
  const porxo50 = porxo * 0.5, garatge0 = 0;
  const total = tancat + porxo50 + garatge0;
  return { tancat, porxo50, garatge0, total, pct: total / NORM.areaSolar * 100, dins: total <= NORM.ocupMax };
}
```

- [ ] **Step 3: HUD per versió** — a `src/ui.js`, `updateNormativaHUD()` esdevé:

```js
import { currentVersion } from './versions.js';
import { planFootprints, planOutlineScene } from './proposta/casa1p.js';
import { ocupacioDesglossada } from './proposta/normativa.js';

export function updateNormativaHUD() {
  const okC = 'var(--ok)', bad = 'var(--cut)';
  const o = document.getElementById('ocupTxt'), e = document.getElementById('edifTxt'), v = document.getElementById('envTxt');
  if (currentVersion() === 'primer') {
    const oc = ocupacioDesglossada(planFootprints());
    o.textContent = `${Math.round(oc.total)} m² (${Math.round(oc.tancat)}+${Math.round(oc.porxo50)}+0) · ${oc.pct.toFixed(0)}%`;
    o.style.color = oc.dins ? okC : bad;
    o.title = 'tancat 100% + porxo 50% + garatge obert 0% (criteri pendent de confirmar)';
    const sostre = planFootprints().tancat;             // 1 planta: sostre = petjada tancada
    e.textContent = Math.round(sostre) + ' m²'; e.style.color = sostre <= NORM.edifMax + 0.5 ? okC : bad;
    let dins = geo.ENV.length >= 3 && planOutlineScene().every(p => inPoly(geo.ENV, p.x, p.z));
    v.textContent = dins ? '✓ dins' : '⚠ fora'; v.style.color = dins ? okC : bad;
    return;
  }
  // ... (branca existent intacta per a la versió solar)
}
```

- [ ] **Step 4: Grups del panell per a la proposta** — a `GROUPS` de `src/ui.js`, afegir (amb un camp nou `ver: 'primer'`):

```js
  { title: 'Rampa (Primer dibuix)', ver: 'primer', items: [
    { id: 'rampaPend', label: 'Pendent de la rampa', min: 8, max: 18, step: 0.5, unit: '%' },
    { id: 'rampaAmple', label: 'Amplada de la rampa', min: 2.8, max: 4.5, step: 0.1, unit: 'm' },
  ] },
  { title: 'Proposta (Primer dibuix)', ver: 'primer', items: [
    { id: 'showRoof', seg: [[true, 'Coberta'], [false, 'Interior']], label: 'Veure coberta o interior' },
    { id: 'showRooms', seg: [[true, 'Sí'], [false, 'No']], label: 'Etiquetes de peces' },
  ] },
```

**Atenció:** els `seg` existents comparen amb `===` entre string del `data-v` i el valor — per a booleans usar strings `'on'/'off'` com fa `pool`, o convertir. Solució mínima: fer `showRoof`/`showRooms` strings `'on'|'off'` a DEFAULTS/PRESET (i a `casa1p.js` comprovar `S.showRoof !== 'off'`). Aplicar-ho coherentment.

En construir els grups (`GROUPS.forEach`), afegir `gd.dataset.ver = g.ver || 'all';` i una funció exportada:

```js
export function updatePanelVersion(v) {
  document.querySelectorAll('#controls .group').forEach(g => {
    g.style.display = (g.dataset.ver === 'all' || g.dataset.ver === v) ? '' : 'none';
  });
}
```

Cridar-la a `initPanel` (final) i des del listener del switcher a `main.js` després de `switchVersion`. En canviar `rampaPend`/`rampaAmple`, cal reestampar el terreny: al listener genèric d'sliders, si `it.id.startsWith('rampa')` → cridar `applyPrimerTerrain()` abans de `rebuild()` (importar de `./proposta/terreny.js`). El mateix en moure `cota` quan la versió és primer.

- [ ] **Step 5: Verificar** — `npm test` PASS. Navegador: HUD mostra `~176 m² (166+10+0) · 21%` en vermell (esperat: el programa excedeix — spec §2) i sostre ~166 ≤ 246 en verd; sliders de rampa reestampen el terreny en viu; els grups de la proposta desapareixen en versió solar. Captura.

- [ ] **Step 6: Commit**

```bash
git add src/proposta/normativa.js src/ui.js src/main.js tests/normativa.test.js
git commit -m "feat: ocupacio desglossada 100/50/0 + panell especific per versio"
```

---

### Task 10: Verificació final, documentació i lliurament

**Files:**
- Modify: `CLAUDE.md` (estat actual + roadmap)
- Modify: `README.md` si descriu els mòduls

- [ ] **Step 1: Suite completa + build** — Run: `npm test` (tot PASS) i `npm run build` (net).

- [ ] **Step 2: Verificació visual completa** (Playwright o manual, `npm run dev`):
  1. Càrrega inicial → versió persistida correcta, sense errors de consola.
  2. «El meu solar» → idèntic al comportament previ (casa L, explanada, balanç).
  3. «Primer dibuix» → plataforma 151, rampa amb llosa des del cantó C, murs ≤ 2,5 visibles, casa 1 planta amb etiquetes, garatge obert al fons connectat a la rampa, porxo + piscina, HUD desglossat.
  4. Commutar 4+ cops → cap fuga (les cases es netegen), estats independents (esculpir en una no afecta l'altra).
  5. Recarregar la pàgina → torna a la darrera versió triada.
  6. Captura PNG de cada versió.

- [ ] **Step 3: Sanejament numèric** — a la consola del navegador o test addicional: el balanç de terres de «Primer dibuix» ha de donar desmunt >> terraplè (trinxera + plataforma en zona alta). Anotar els m³ per comentar-los amb Marc.

- [ ] **Step 4: Actualitzar `CLAUDE.md`** — secció 3 (estat): afegir el commutador de versions i els mòduls `src/proposta/*`, `src/interp.js`, `src/versions.js`; NORM segons PGOU 2025; roadmap: marcar «distribució interior» com a iniciada (planta 1P data-driven).

- [ ] **Step 5: Commit + push de la branca**

```bash
git add CLAUDE.md README.md
git commit -m "docs: estat del Primer dibuix i normativa PGOU 2025"
git push -u origin primer-dibuix
```

- [ ] **Step 6: Presentar a Marc** — captures de les dues versions + xifres (pendent real de la rampa, alçades de mur màximes, m³ de terres, ocupació desglossada) i demanar OK per al merge a `main` (skill: finishing-a-development-branch).

---

## Self-review (fet)

- **Cobertura spec:** §2 decisions → Tasks 1, 4, 8, 9 · §3 costats → Global Constraints + test Task 4 · §4 rampa → Task 4 · §5 murs → Task 6 · §6 plataforma → Task 5 · §7 casa → Task 8 · §8 commutador → Task 3 · §9 fidelitat → Tasks 1-2 · §11 verificació → Task 10. ✔
- **Placeholder scan:** el pseudo-exemple «NO s'ha de fer» de Task 8 Step 3 està marcat explícitament i seguit del codi real. Cap TBD. ✔
- **Consistència de tipus:** `wallSpec` retorna `[{h, setback}]` i el render de Task 7 consumeix exactament això; `planFootprints()` retorna `{tancat, porxo, garatge}` i `ocupacioDesglossada` el consumeix; `showRoof/showRooms` com a `'on'|'off'` queda decidit a Task 9 Step 4 i afecta Task 8 (comprovar `!== 'off'`). ✔
