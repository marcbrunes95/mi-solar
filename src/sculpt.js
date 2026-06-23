// Pincel de esculpido: en modo "esculpir" desactiva OrbitControls y, al
// arrastrar sobre el terreno, sube/baja/aplana el DEM bajo el cursor.
import * as THREE from 'three';
import { S } from './state.js';
import { sculptDEM, getTerrain } from './terrain.js';

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let deps = null, active = false, painting = false, dirty = false, ended = false;

export function initSculpt(d) {
  deps = d;
  const el = deps.renderer.domElement;
  el.addEventListener('pointerdown', onDown);
  el.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
}

export function isSculpting() { return active; }
export function setSculpt(on) {
  active = on;
  deps.controls.enabled = !on;                 // libera el ratón/táctil para pintar
  deps.renderer.domElement.style.cursor = on ? 'crosshair' : '';
}

function pick(e) {
  const r = deps.renderer.domElement.getBoundingClientRect();
  ndc.x = ((e.clientX - r.left) / r.width) * 2 - 1;
  ndc.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  ray.setFromCamera(ndc, deps.camera);
  const m = getTerrain(); if (!m) return null;
  const hit = ray.intersectObject(m, false);
  return hit.length ? hit[0].point : null;
}

function apply(e) {
  const p = pick(e); if (!p) return;
  sculptDEM(p.x, p.z, S.brushR, S.brushStrength, S.brushMode);
  dirty = true;
}

function onDown(e) { if (active) { painting = true; apply(e); } }
function onMove(e) { if (active && painting) apply(e); }
function onUp() { if (painting) { painting = false; ended = true; } }

// llamado cada frame: refresco ligero mientras se pinta, completo al soltar
export function sculptTick() {
  if (dirty) { dirty = false; deps.onEdit(); }
  if (ended) { ended = false; deps.onEditEnd(); }
}
