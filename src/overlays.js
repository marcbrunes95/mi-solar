// Capas informativas activables desde el cuadro PARCELA · FINCA 5612:
//  · curvas de nivel (cada 1 m) con su cota          → S.showContours
//  · lados rectos (Norte / Oeste) con su longitud    → S.showEdges
//  · lado calle (curvo) con su longitud              → S.showStreet
import * as THREE from 'three';
import { S, geo, PARCELA } from './state.js';
import { inPlot } from './parcela.js';
import { heightAt } from './terrain.js';
import { makeLabel } from './scene.js';

let overlay = null;

export function initOverlays(scene) {
  overlay = new THREE.Group();
  scene.add(overlay);
}

function clearGroup(g) {
  while (g.children.length) {
    const o = g.children.pop();
    if (o.geometry) o.geometry.dispose();
    if (o.material) { if (o.material.map) o.material.map.dispose(); if (o.material.dispose) o.material.dispose(); }
    g.remove(o);
  }
}

function fmtM(v) { return v.toFixed(2).replace('.', ',') + ' m'; }

// cruce de una arista (A,hA)-(B,hB) con la cota L
function cross(ax, az, ha, bx, bz, hb, L) {
  const t = (L - ha) / (hb - ha);
  return [ax + t * (bx - ax), az + t * (bz - az)];
}

function buildContours() {
  const { BB, SP } = geo;
  const segByLevel = new Map();   // nivel -> [[x,y,z,x,y,z], ...]
  for (let x = BB.minx; x < BB.maxx - 1e-6; x += SP) {
    for (let z = BB.minz; z < BB.maxz - 1e-6; z += SP) {
      const cx = x + SP / 2, cz = z + SP / 2;
      if (!inPlot(cx, cz)) continue;
      const C = [[x, z], [x + SP, z], [x + SP, z + SP], [x, z + SP]];
      const h = C.map(p => heightAt(p[0], p[1]));
      const lo = Math.ceil(Math.min(...h)), hi = Math.floor(Math.max(...h));
      for (let L = lo; L <= hi; L++) {
        const cp = [];
        for (let e = 0; e < 4; e++) {
          const a = C[e], b = C[(e + 1) % 4], ha = h[e], hb = h[(e + 1) % 4];
          if ((ha - L) * (hb - L) < 0) cp.push(cross(a[0], a[1], ha, b[0], b[1], hb, L));
        }
        if (cp.length < 2) continue;
        let arr = segByLevel.get(L); if (!arr) { arr = []; segByLevel.set(L, arr); }
        const y = L + 0.08;
        arr.push([cp[0][0], y, cp[0][1], cp[1][0], y, cp[1][1]]);
        if (cp.length === 4) arr.push([cp[2][0], y, cp[2][1], cp[3][0], y, cp[3][1]]);
      }
    }
  }
  const matMinor = new THREE.LineBasicMaterial({ color: 0xcdd6dd });
  const matMajor = new THREE.LineBasicMaterial({ color: 0x33d6be });
  segByLevel.forEach((segs, L) => {
    const flat = [];
    segs.forEach(s => flat.push(...s));
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(flat, 3));
    overlay.add(new THREE.LineSegments(g, (L % 5 === 0) ? matMajor : matMinor));
    // una sola etiqueta por curva, en su segmento central (repartidas por la pendiente)
    const mid = segs[Math.floor(segs.length / 2)];
    const lab = makeLabel(L + ' m', 3.2);
    lab.position.set(mid[0], L + 0.9, mid[2]);
    overlay.add(lab);
  });
}

function highlightLine(pts, color) {
  const v = pts.map(p => new THREE.Vector3(p.x, heightAt(p.x, p.z) + 0.18, p.z));
  overlay.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(v), new THREE.LineBasicMaterial({ color })));
  // tubo fino para que el resaltado se vea con grosor
  for (let i = 0; i < v.length - 1; i++) {
    const a = v[i], b = v[i + 1], mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, len, 8), new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
    cyl.position.copy(mid); cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    overlay.add(cyl);
  }
}

function labelAt(p, text) {
  const lab = makeLabel(text, 5);
  lab.position.set(p.x, heightAt(p.x, p.z) + 1.4, p.z);
  overlay.add(lab);
}

export function buildOverlays() {
  if (!overlay) return;
  clearGroup(overlay);
  const pts = geo.PLOT.pts, n = pts.length;

  if (S.showContours) buildContours();

  if (S.showEdges) {
    // lado Norte: pts[0]→pts[1]   ·   lado Oeste: pts[n-1]→pts[0]
    highlightLine([pts[0], pts[1]], 0xffd166);
    highlightLine([pts[n - 1], pts[0]], 0xffd166);
    const mN = { x: (pts[0].x + pts[1].x) / 2, z: (pts[0].z + pts[1].z) / 2 };
    const mO = { x: (pts[n - 1].x + pts[0].x) / 2, z: (pts[n - 1].z + pts[0].z) / 2 };
    labelAt(mN, 'Nord · ' + fmtM(PARCELA.Lnorte));
    labelAt(mO, 'Oest · ' + fmtM(PARCELA.Loeste));
  }

  if (S.showStreet) {
    const arc = [];
    for (let i = geo.PLOT.streetFrom; i <= geo.PLOT.streetTo; i++) arc.push(pts[i]);
    highlightLine(arc, 0x4fd2ff);
    const mid = arc[Math.floor(arc.length / 2)];
    labelAt(mid, 'Carrer · ' + fmtM(PARCELA.Lcalle));
  }
}
