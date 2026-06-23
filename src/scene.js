// Escena Three.js: renderer, cámara con OrbitControls, luces, sol y cielo.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { S, geo } from './state.js';

export let renderer, scene, camera, controls, sun;

export function makeSky() {
  const c = document.createElement('canvas'); c.width = 2; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#aacbe6'); g.addColorStop(0.55, '#cfe0ee'); g.addColorStop(1, '#e8eef2');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 2, 256);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}

function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
export function makeLabel(text, w) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(14,18,22,.82)'; roundRect(x, 2, 12, 252, 40, 8); x.fill();
  x.fillStyle = '#e7eef4'; x.font = '600 22px ui-monospace,Menlo,monospace'; x.textBaseline = 'middle'; x.fillText(text, 14, 34);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
  s.scale.set(w || 7, (w || 7) / 4, 1); return s;
}

export function initScene(container) {
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  scene = new THREE.Scene();
  scene.background = makeSky();

  camera = new THREE.PerspectiveCamera(48, 1, 0.1, 4000);

  sun = new THREE.DirectionalLight(0xfff4e0, 2.1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1; sun.shadow.camera.far = 400; sun.shadow.bias = -0.0004;
  scene.add(sun); scene.add(sun.target);
  scene.add(new THREE.HemisphereLight(0xbcd6f0, 0x4a4036, 0.85));
  scene.add(new THREE.AmbientLight(0xffffff, 0.18));

  const baseGround = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: 0x141b20, roughness: 1 }));
  baseGround.rotation.x = -Math.PI / 2; baseGround.position.y = 140; baseGround.receiveShadow = true;
  scene.add(baseGround);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.maxPolarAngle = Math.PI / 2 - 0.04;
  controls.minDistance = 8; controls.maxDistance = 600;

  onResize();
  return { renderer, scene, camera, controls, sun };
}

export function updateSun() {
  const az = S.solAz * Math.PI / 180, al = S.solAlt * Math.PI / 180;
  const R = Math.max(geo.BB.maxx - geo.BB.minx, geo.BB.maxz - geo.BB.minz) * 1.6 + 60;
  sun.position.set(S.posX + Math.cos(al) * Math.sin(az) * R, S.cota + Math.sin(al) * R, S.posZ + Math.cos(al) * Math.cos(az) * R);
  sun.target.position.set(S.posX, S.cota, S.posZ);
  const r = Math.max(geo.BB.maxx - geo.BB.minx, geo.BB.maxz - geo.BB.minz) * 0.8;
  const sc = sun.shadow.camera; sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r; sc.updateProjectionMatrix();
}

export function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
}
