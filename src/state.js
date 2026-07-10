// ============================================================
//  Datos FIJOS de la parcela y la normativa + estado editable
// ------------------------------------------------------------
//  Finca 5612 · Ref. catastral 5849052DG3054N0001FJ
//  Carrer del Pilar 37B, Lliçà de Vall (Vallès Oriental)
// ============================================================
import { TOPO_MEAS } from './topo.js';

// Geometría REAL de la parcela, medida en el aixecament topogràfic T-2631
// (juny 2026) — coincide con la Nota Simple (821,09 m²) dentro de la
// tolerancia del topográfico. Triángulo con un lado curvo (la calle):
// lados rectos 37,49 y 38,28 m, lado calle 42,68 m (arco) / 39,82 (cuerda),
// superficie 820,56 m². La forma exacta se carga desde TOPO_BOUNDARY
// (src/topo.js); estos valores son los rótulos del plano para las etiquetas.
export const PARCELA = {
  Lnorte: TOPO_MEAS.lNord,   // costat recte veí  A→B
  Loeste: TOPO_MEAS.lOest,   // costat recte veí  C→A
  Lcalle: TOPO_MEAS.calleArc,
  area: TOPO_MEAS.area
};

// Cota MÁS BAJA del terreno natural. El topográfico da cotas reales
// 146,35–155,28 m (~8,9 m de desnivel); baja hacia la calle (SE) y sube
// hacia el fondo (NW). heightAt() trabaja en cotas ABSOLUTAS igual que
// S.cota, la explanada y la casa. El DEM se siembra con TOPO_POINTS.
export const COTA_BASE = 146.35;

// Normativa urbanística clau 3D — taula PGOU març 2025 (aportada por Marc),
// recalculada sobre los 820,56 m² del topográfico T-2631. NO tocar sin fuente.
export const NORM = {
  areaSolar: 820.56,
  ocupPct: 20,          // ocupación máxima (% de suelo)
  ocupMax: 164.11,      // 20% de 820,56
  edifRatio: 0.30,      // m² techo / m² suelo (PGOU 2025; la fitxa antigua decía 0,25)
  edifMax: 246.17,      // 0,30 × 820,56
  espaiLliure: 287.20   // espai lliure agrupat mínimo (35%)
};

// Valores por defecto editables desde el panel.
export const DEFAULTS = {
  // Terreno (la forma es fija; estos parámetros modelan el relieve)
  desnivel: 8.9,      // ~8,9 m según el topográfico (cotas 146,35–155,28)
  subeAz: 315,        // sube hacia el NO (baja hacia la calle, SE). 0=N 90=E 180=S 270=O
  irregular: 0.4,

  // Retranqueos (editables; confirmar cuál lindero recto es el "fondo")
  sbCarrer: 10,       // separación a la calle / frente
  sbNord: 5,          // lindero Norte (vecino nº 39)
  sbOest: 5,          // lindero Oeste (vecino nº 37)

  // Explanada (la cota se mueve en el entorno real ~146–155 m)
  cota: 150.0,
  margen: 1.5,
  posX: 0,
  posZ: -1,

  // Casa. Forma 'L' (abierta al SE, jardín/vistas) o 'box' (caja/cuadrado).
  // En L el techo ≈ fW·fD·(1−notch²)·plantas ≈ 12·10·0,84·2 ≈ 202 m²,
  // dentro del límite de edificabilidad (205 m²) y ≈ SUP. HABITATGE 206 m².
  shape: 'L',         // 'L' | 'box'
  notch: 0.4,         // tamaño de la muesca de la L (fracción de fW y fD)
  fW: 12,
  fD: 10,
  plantas: 2,
  altPlanta: 2.9,
  roof: 'flat',
  roofH: 2.4,

  // Piscina (~20 m²) en el jardín SE
  pool: 'on',         // 'on' | 'off'
  poolW: 5,
  poolD: 4,
  poolX: 7,
  poolZ: 7,

  // Capas visibles (toggles del cuadro PARCELA · FINCA 5612)
  showContours: true,   // curvas de nivel (Desnivel)
  showEdges: false,     // lados rectos (Norte / Oeste) con su longitud
  showStreet: false,    // lado calle (curvo) con su longitud

  // Esculpir terreno (pincel sobre el DEM)
  brushMode: 'lower',   // 'raise' | 'lower' | 'flat'
  brushR: 4,            // radio del pincel (m)
  brushStrength: 0.25,  // intensidad por pasada (m)

  // Valoración del movimiento de tierras (tarifas orientativas, editables)
  cExc: 9,              // €/m³ excavación (desmonte)
  cFill: 7,             // €/m³ relleno (terraplén)
  cTrans: 8,            // €/m³ transporte a/desde vertedero (sobre el neto)
  truckCap: 8,          // m³ por camión

  // Sol
  solAz: 175,
  solAlt: 50,

  // Versió «Primer dibuix» (proposta 1 planta + rampa)
  padOn: true,          // explanada rectangular clàssica (versió solar)
  rampaOn: false,       // rampa del costat «Oest» legal (MUR, segment C→A)
  rampaPend: 12,        // % pendent
  rampaAmple: 3.2,      // m d'amplada
  showRoof: 'on',       // coberta de la casa-pla visible ('on'|'off')
  showRooms: 'on',      // etiquetes d'habitacions ('on'|'off')
  casaRot: 0,           // rotació de la casa-pla (graus; −18,2 = paral·lela al MUR)
  showTrees: 'on',      // arbres perimetrals ('on'|'off')
  cotaFront: 149,       // terrassa davantera de la casa (Primer dibuix)
  poolCota: 0           // cota pròpia de la piscina (0 = segueix S.cota)
};

// Estado mutable (se modifica in-place; nunca se reasigna)
export const S = { ...DEFAULTS };

// Escenarios guardados para comparar movimiento de tierras (A / B)
export const scenarios = { A: null, B: null };

// Store geométrico compartido entre módulos
export const geo = {
  PLOT: null,     // { pts, streetFrom, streetTo, area }
  SP: 1,          // tamaño de celda del terreno (m)
  BB: null,       // bounding box { minx, maxx, minz, maxz }
  ENV: [],        // polígono de la zona edificable
  DEM: null,      // malla de alturas editable { x0,z0,dx,dz,nx,nz,h,base }
  projMin: 0,     // (sin uso desde el DEM; se conserva por compatibilidad)
  projSpan: 1
};

export function resetState() {
  Object.assign(S, DEFAULTS);
}
