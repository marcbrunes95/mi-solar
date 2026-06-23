// Clic sobre la escena → ficha flotante con las medidas del objeto tocado
// (casa con desglose, piscina, explanada o cota del terreno).
import * as THREE from 'three';
import { S, geo } from './state.js';
import { getHouse, getPool, getPad } from './buildings.js';
import { getTerrain, heightAt, baseHeightAt } from './terrain.js';
import { isSculpting } from './sculpt.js';

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let deps = null, card = null, downX = 0, downY = 0;

const m = v => (Math.round(v * 100) / 100).toLocaleString('es-ES') + ' m';
const m2 = v => (Math.round(v * 10) / 10).toLocaleString('es-ES') + ' m²';

export function initMeasure(d) {
  deps = d;
  card = document.createElement('div'); card.id = 'measure'; card.style.display = 'none';
  document.body.appendChild(card);
  card.addEventListener('pointerdown', e => e.stopPropagation());
  const el = deps.renderer.domElement;
  el.addEventListener('pointerdown', e => { downX = e.clientX; downY = e.clientY; });
  el.addEventListener('pointerup', onUp);
}

function hide() { if (card) card.style.display = 'none'; }

function onUp(e) {
  if (isSculpting()) return;                                   // en modo pincel, no medir
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return; // fue un giro de cámara
  const objs = [getHouse(), getPool(), getPad(), getTerrain()].filter(Boolean);
  const r = deps.renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, deps.camera);
  const hits = ray.intersectObjects(objs, true);
  if (!hits.length) { hide(); return; }
  let o = hits[0].object; while (o && !o.userData.kind) o = o.parent;
  if (!o) { hide(); return; }
  show(o.userData.kind, hits[0].point, e.clientX, e.clientY);
}

function rows(kind, p) {
  if (kind === 'casa') {
    const Lf = S.shape === 'L' ? (1 - S.notch * S.notch) : 1;
    const foot = S.fW * S.fD * Lf, alto = S.plantas * S.altPlanta;
    const r = [
      ['Forma', S.shape === 'L' ? 'L (abre al SE)' : 'Caja'],
      ['Ocupa (huella)', m2(foot)],
      ['Sostre (techo)', m2(foot * S.plantas)],
      ['Ancho × fondo', m(S.fW) + ' × ' + m(S.fD)],
      ['Altura', m(alto) + ' (' + S.plantas + ' plantes × ' + m(S.altPlanta) + ')'],
    ];
    if (S.shape === 'L') {
      const nx = S.fW * S.notch, nz = S.fD * S.notch;
      r.push(['Ala nord', m(S.fW) + ' × ' + m(S.fD - nz)]);
      r.push(['Ala oest', m(S.fW - nx) + ' × ' + m(nz)]);
    }
    return { t: 'CASA', r };
  }
  if (kind === 'piscina') {
    return { t: 'PISCINA', r: [['Ancho × largo', m(S.poolW) + ' × ' + m(S.poolD)], ['Superficie', m2(S.poolW * S.poolD)]] };
  }
  if (kind === 'explanada') {
    const pw = S.fW + 2 * S.margen, pd = S.fD + 2 * S.margen;
    return { t: 'EXPLANADA', r: [['Ancho × fondo', m(pw) + ' × ' + m(pd)], ['Superficie', m2(pw * pd)], ['Cota', m(S.cota)], ['Margen a la casa', m(S.margen)]] };
  }
  // terreno: cota en el punto tocado
  const h = heightAt(p.x, p.z), dvsCota = h - S.cota, mov = h - baseHeightAt(p.x, p.z);
  return {
    t: 'TERRENO', r: [
      ['Cota aquí', m(h)],
      ['Respecto a la explanada', (dvsCota >= 0 ? '+' : '') + m(dvsCota)],
      ['Esculpido vs natural', Math.abs(mov) < 0.05 ? 'sin tocar' : (mov >= 0 ? '+' : '') + m(mov)],
    ]
  };
}

function show(kind, p, cx, cy) {
  const { t, r } = rows(kind, p);
  card.innerHTML = `<div class="mt">${t}<button class="mx">×</button></div>` +
    r.map(([k, v]) => `<div class="mr"><span>${k}</span><b>${v}</b></div>`).join('');
  card.style.display = 'block';
  const w = 220, vw = window.innerWidth, vh = window.innerHeight;
  card.style.left = Math.min(cx + 14, vw - w - 10) + 'px';
  card.style.top = Math.min(cy + 8, vh - 180) + 'px';
  card.querySelector('.mx').addEventListener('click', hide);
}
