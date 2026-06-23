// ============================================================
//  Datos FIJOS de la parcela y la normativa + estado editable
// ------------------------------------------------------------
//  Finca 5612 · Ref. catastral 5849052DG3054N0001FJ
//  Carrer del Pilar 37B, Lliçà de Vall (Vallès Oriental)
// ============================================================

// Geometría legal de la parcela (Nota Simple): triángulo con un lado
// curvo (la calle). Lados rectos 37,62 (N) y 38,28 (O); lado calle 42,64
// (arco). Superficie 821,09 m². thetaDeg controla el ángulo en la esquina NO.
export const PARCELA = {
  Lnorte: 37.62,
  Loeste: 38.28,
  Lcalle: 42.64,
  area: 821.09,
  thetaDeg: 55
};

// Cota MÁS BAJA del terreno natural (curvas de nivel ~146–154 m, ~8 m de
// desnivel). heightAt() trabaja en cotas ABSOLUTAS, igual que S.cota, la
// explanada y la casa: terreno ∈ [COTA_BASE, COTA_BASE + desnivel].
export const COTA_BASE = 146;

// Normativa urbanística (Fitxa, clau 3D · ciutat jardí, Pla "Can Gordé")
export const NORM = {
  areaSolar: 821.09,
  ocupPct: 20,        // ocupación máxima (% de suelo)
  edifRatio: 0.25,    // edificabilidad (m² techo / m² suelo)
  ocupMax: 164.2,     // 20% de 821 m²
  edifMax: 205.25     // 0,25 × 821 m²
};

// Valores por defecto editables desde el panel.
export const DEFAULTS = {
  // Terreno (la forma es fija; estos parámetros modelan el relieve)
  desnivel: 7.5,      // ~8 m según las curvas de nivel (cotas ~146–154)
  subeAz: 315,        // sube hacia el NO (baja hacia la calle, SE). 0=N 90=E 180=S 270=O
  irregular: 0.4,

  // Retranqueos (editables; confirmar cuál lindero recto es el "fondo")
  sbCarrer: 10,       // separación a la calle / frente
  sbNord: 5,          // lindero Norte (vecino nº 39)
  sbOest: 5,          // lindero Oeste (vecino nº 37)

  // Explanada (la cota se mueve en el entorno real ~146–154 m)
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
  solAlt: 50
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
