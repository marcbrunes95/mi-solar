// Versions commutables del projecte: «El meu solar» (escena clàssica),
// «Primer dibuix» (casa 1 planta + rampa) i «Segon dibuix» (Proposta
// Soterrani Unificat). Cada versió guarda un snapshot complet de S + una
// còpia del DEM esculpit, i es restauren en canviar.
import { S, DEFAULTS, geo } from './state.js';
import { applyPrimerTerrain } from './proposta/terreny.js';
import { applySegonTerrain } from './proposta/segon/zones.js';
import { resetDEM } from './terrain.js';

export const PRIMER_PRESET = {
  // casa a cota 153 (Marc, 2026-07-10). Al 12% la rampa no arribaria (calen
  // 35,5 m i el costat útil en fa 32): pendent per defecte 14% (màx 18, editable)
  cota: 153, cotaFront: 149, padOn: false, rampaOn: true, rampaPend: 14, rampaAmple: 3.2,
  // piscina ben DINS de la plataforma 153 (a >2 m de les vores, que no pengi)
  plantas: 1, pool: 'on', poolW: 5, poolD: 4, poolX: -4, poolZ: 4, poolCota: 0,
  // posició i rotació: paral·lela al costat MUR (com a l'esbós de l'arquitecte);
  // és la posició de MÍNIMA invasió dels retranqueigs — el volum de 18,6 m no
  // cap sencer dins la zona edificable (210 m²): tema a iterar amb l'arquitecte
  posX: -2, posZ: -4.75, casaRot: -18.2, showRoof: 'on', showRooms: 'on',
  showTrees: 'off'
};

export const SEGON_PRESET = {
  // «Proposta Soterrani Unificat» (rev. imatge Marc, 2026-07-11): plataforma
  // única a 150 amb mur frontal continu 147→150 i GARATGE encastat al mur
  // obrint directament al carrer (~146,9); casa d'1 planta a 150 (12,6×8,4,
  // rot −12° — CAP DINS la zona edificable), jardí aterrassat 151/152,
  // piscina a 150 amb tarima. Proposta plenament normativa.
  cota: 150, padOn: false, rampaOn: false, plantas: 1,
  pool: 'on', poolW: 5, poolD: 4, poolX: -8.5, poolZ: 2.5, poolCota: 0,
  posX: -1, posZ: -3.5, casaRot: -12, showRoof: 'on', showRooms: 'off',
  showTrees: 'off'
};

export const TERCER_PRESET = {
  // «Tercer dibuix» (Marc, 2026-07-12): el Primer a 2 plantes — mateixos
  // nivells/rampa/posició; garatge i traster INTEGRATS al volum de PB
  // (l'ocupació supera el màxim per decisió explícita — HUD honest en vermell)
  ...PRIMER_PRESET, plantas: 2
};

const PRESETS = { primer: PRIMER_PRESET, segon: SEGON_PRESET, tercer: TERCER_PRESET };
const APPLY = { primer: applyPrimerTerrain, segon: applySegonTerrain, tercer: applyPrimerTerrain, solar: resetDEM };

const KEY = 'mi-solar-version';
const VALID = ['solar', 'primer', 'segon', 'tercer'];
let cur = (typeof localStorage !== 'undefined' && VALID.includes(localStorage.getItem(KEY))) ? localStorage.getItem(KEY) : 'solar';
const saved = { solar: null, primer: null, segon: null, tercer: null };

export function currentVersion() { return cur; }

// re-estampar el terreny de la versió activa (sliders de cotes/rampa)
export function applyVersionTerrain() { APPLY[cur](); }

// aplicar la versió persistida a l'arrencada (després de buildPlot+buildDEM)
export function initVersion() {
  if (cur !== 'solar') { Object.assign(S, DEFAULTS, PRESETS[cur]); APPLY[cur](); }
}

export function switchVersion(v, { rebuild }) {
  if (v === cur || !VALID.includes(v)) return;
  saved[cur] = { snap: { ...S }, dem: geo.DEM.h.slice() };
  cur = v; localStorage.setItem(KEY, v);
  if (saved[v]) { Object.assign(S, saved[v].snap); geo.DEM.h.set(saved[v].dem); }
  else { Object.assign(S, DEFAULTS, PRESETS[v] || {}); APPLY[v](); }
  rebuild();
}
