// Zona groga de l'esbós de l'arquitecte: plataforma a S.cota (151) al
// centre-est de la parcel·la. Polígon digitalitzat aproximat — iterable
// visualment amb Marc; tots els vèrtexs DINS de la parcel·la (test ho vigila).
// Pot solapar-se amb la franja de la rampa: allà mana la rampa.
import { inPoly } from '../parcela.js';

export const PLAT_POLY = [
  { x: -13.0, z: -14.0 }, { x: 12.0, z: -8.6 }, { x: 18.0, z: -4.5 },
  { x: 11.0, z: 5.0 }, { x: 1.0, z: 10.0 }, { x: -9.0, z: 7.0 }, { x: -13.5, z: -4.0 }
];

export function inPlataforma(x, z) { return inPoly(PLAT_POLY, x, z); }
