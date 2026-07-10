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

// Terrassa DAVANTERA de la casa (cap al carrer, SE), aplanada a S.cotaFront
// (149): comparteix la vora sud amb PLAT_POLY i acaba en un mur de contenció
// que reté el reblert sobre el terreny natural (~147,3–148,1 a la vora).
export const FRONT_POLY = [
  { x: 11.0, z: 5.0 }, { x: 1.0, z: 10.0 }, { x: -9.0, z: 7.0 },
  { x: -8.0, z: 11.0 }, { x: 4.0, z: 14.0 }, { x: 13.0, z: 7.0 }
];

export function inFront(x, z) { return inPoly(FRONT_POLY, x, z); }
