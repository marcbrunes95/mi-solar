// IDW LOCAL (k veïns més propers): fidel als punts del topogràfic.
// La IDW global suavitzava fins a ~0,8 m a mitja pendiente (error conocido:
// p. ej. cantó C 148,94 vs 148,74 real).
export function idwLocal(points, x, z, k = 10) {
  const s = points
    .map(p => ({ h: p.h, d2: (p.x - x) ** 2 + (p.z - z) ** 2 }))
    .sort((a, b) => a.d2 - b.d2)
    .slice(0, k);
  let num = 0, den = 0;
  // sòl de 0,09 m² (~0,3 m): prou baix perquè un punt del topogràfic situat
  // al mateix node es reprodueixi quasi exacte, prou alt per no fer pics
  for (const c of s) { const w = 1 / (c.d2 + 0.09); num += w * c.h; den += w; }
  return num / den;
}
