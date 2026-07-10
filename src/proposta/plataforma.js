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

// Terrassa DAVANTERA de la casa aplanada a S.cotaFront (149): banda en L que
// envolta la plataforma pel SUD i per l'EST (tota la façana que dona al
// carrer, on el natural està a ~146,9–148,7). Comparteix les vores amb
// PLAT_POLY i acaba en un mur de contenció que reté el reblert.
export const FRONT_POLY = [
  // vora interior (= costats sud i est de PLAT_POLY, en sentit invers)
  { x: 12.0, z: -8.6 }, { x: 18.0, z: -4.5 }, { x: 11.0, z: 5.0 },
  { x: 1.0, z: 10.0 }, { x: -9.0, z: 7.0 },
  // vora exterior (el mur), de oest a est fins vora el cantó C
  { x: -8.0, z: 11.0 }, { x: 4.0, z: 14.0 }, { x: 13.0, z: 7.0 },
  { x: 17.0, z: 1.0 }, { x: 19.5, z: -5.5 }
];

export function inFront(x, z) { return inPoly(FRONT_POLY, x, z); }
