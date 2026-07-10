// Dues versions commutables del projecte: «El meu solar» (escena clàssica) i
// «Primer dibuix» (proposta 1 planta + rampa). Cada versió guarda un snapshot
// complet de S + una còpia del DEM esculpit, i es restauren en canviar.
import { S, DEFAULTS, geo } from './state.js';
import { applyPrimerTerrain } from './proposta/terreny.js';
import { resetDEM } from './terrain.js';

export const PRIMER_PRESET = {
  // casa a cota 153 (Marc, 2026-07-10). Al 12% la rampa no arribaria (calen
  // 35,5 m i el costat útil en fa 32): pendent per defecte 14% (màx 18, editable)
  cota: 153, cotaFront: 149, padOn: false, rampaOn: true, rampaPend: 14, rampaAmple: 3.2,
  // piscina ben DINS de la plataforma 153 (a >2 m de les vores, que no pengi)
  plantas: 1, pool: 'on', poolW: 5, poolD: 4, poolX: -4, poolZ: 4,
  // posició i rotació: paral·lela al costat MUR (com a l'esbós de l'arquitecte);
  // és la posició de MÍNIMA invasió dels retranqueigs — el volum de 18,6 m no
  // cap sencer dins la zona edificable (210 m²): tema a iterar amb l'arquitecte
  posX: -2, posZ: -4.75, casaRot: -18.2, showRoof: 'on', showRooms: 'on',
  showTrees: 'off'
};

const KEY = 'mi-solar-version';
let cur = (typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === 'primer') ? 'primer' : 'solar';
const saved = { solar: null, primer: null };

export function currentVersion() { return cur; }

// aplicar la versió persistida a l'arrencada (després de buildPlot+buildDEM)
export function initVersion() {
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
