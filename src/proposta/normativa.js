// Còmput d'ocupació de la proposta — criteri de Marc (2026-07-10), PENDENT
// de contrastar amb l'arquitecte: tancat 100% · porxo 50% · garatge obert 0%.
import { NORM } from '../state.js';

export function ocupacioDesglossada({ tancat, porxo, garatge }) {
  const porxo50 = porxo * 0.5, garatge0 = 0;
  const total = tancat + porxo50 + garatge0;
  return { tancat, porxo50, garatge0, total, pct: total / NORM.areaSolar * 100, dins: total <= NORM.ocupMax };
}
