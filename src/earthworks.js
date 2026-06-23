// Movimiento de tierras. Compara el TERRENO FINAL contra el TERRENO ORIGINAL
// (base del DEM, el del plano) en toda la parcela:
//   · terreno final = cota de la explanada bajo la casa; el DEM esculpido fuera.
//   · cut  = material a EXCAVAR (el final queda por debajo del original)
//   · fill = material a APORTAR (el final queda por encima del original)
// Así cuenta tanto la plataforma como lo que esculpas a mano (rampa, sótano…).
import { S, geo } from './state.js';
import { inPlot, inPad } from './parcela.js';
import { heightAt, baseHeightAt } from './terrain.js';

function finalHeight(x, z) { return inPad(x, z) ? S.cota : heightAt(x, z); }

export function computeVolumes() {
  const { BB, SP } = geo, cell = SP * SP;
  let cut = 0, fill = 0;
  for (let x = BB.minx; x < BB.maxx - 1e-6; x += SP) {
    for (let z = BB.minz; z < BB.maxz - 1e-6; z += SP) {
      const cx = x + SP / 2, cz = z + SP / 2;
      if (!inPlot(cx, cz)) continue;
      const d = baseHeightAt(cx, cz) - finalHeight(cx, cz);
      if (d > 0) cut += d * cell; else fill += -d * cell;
    }
  }
  return { cut, fill };
}

// cota de la explanada que iguala desmonte y terraplén (considera el terreno ya esculpido)
export function cotaCompensacion() {
  const { BB, SP } = geo;
  let lo = 1e9, hi = -1e9;
  for (let x = BB.minx; x < BB.maxx - 1e-6; x += SP) {
    for (let z = BB.minz; z < BB.maxz - 1e-6; z += SP) {
      const cx = x + SP / 2, cz = z + SP / 2;
      if (!inPad(cx, cz) || !inPlot(cx, cz)) continue;
      const h = baseHeightAt(cx, cz); if (h < lo) lo = h; if (h > hi) hi = h;
    }
  }
  if (!isFinite(lo)) return S.cota;
  const net = (H) => {
    let c = 0, f = 0;
    for (let x = BB.minx; x < BB.maxx - 1e-6; x += SP) {
      for (let z = BB.minz; z < BB.maxz - 1e-6; z += SP) {
        const cx = x + SP / 2, cz = z + SP / 2;
        if (!inPad(cx, cz) || !inPlot(cx, cz)) continue;
        const d = baseHeightAt(cx, cz) - H; if (d > 0) c += d; else f += -d;
      }
    }
    return c - f;
  };
  for (let k = 0; k < 44; k++) { const m = (lo + hi) / 2; (net(m) > 0) ? (lo = m) : (hi = m); }
  return Math.round(((lo + hi) / 2) * 10) / 10;
}
