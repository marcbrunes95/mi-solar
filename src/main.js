// ============================================================
//  MI SOLAR — punto de entrada
//  Une parcela + terreno + casa + decoración + normativa + UI.
// ============================================================
import './style.css';
import { S, geo, resetState } from './state.js';
import { buildPlot } from './parcela.js';
import { initScene, renderer, scene, camera, controls, updateSun, onResize } from './scene.js';
import { buildTerrain, buildDEM, resetDEM } from './terrain.js';
import { buildPad, buildHouse, clearHouse, buildPool } from './buildings.js';
import { buildPlanHouse, clearPlanHouse } from './proposta/casa1p.js';
import { buildSegonHouse, clearSegonHouse } from './proposta/segon/casa2p.js';
import { buildTercerHouse, clearTercerHouse } from './proposta/tercer/casa3.js';
import { buildSegon } from './proposta/segon/render2.js';
import { initDecor, buildDecor } from './decor.js';
import { initOverlays, buildOverlays } from './overlays.js';
import { computeVolumes, cotaCompensacion } from './earthworks.js';
import { initPanel, updateBalanceHUD, updateNormativaHUD, updatePanelVersion, syncControls, setControl } from './ui.js';
import { initSculpt, setSculpt, isSculpting, sculptTick } from './sculpt.js';
import { initMeasure } from './measure.js';
import { initVersion, switchVersion, currentVersion } from './versions.js';
import { buildProposta } from './proposta/render.js';

// 1) geometría de la parcela + malla de alturas editable (DEM) + versión persistida
buildPlot();
buildDEM();
initVersion();

// 2) escena
initScene(document.getElementById('app'));
initDecor(scene);
initOverlays(scene);

// 3) reconstrucción completa (se llama ante cualquier cambio)
function rebuild() {
  buildTerrain(scene);
  buildPad(scene);
  const v = currentVersion();
  if (v === 'primer') { clearHouse(scene); clearSegonHouse(scene); clearTercerHouse(scene); buildPlanHouse(scene); }
  else if (v === 'segon') { clearHouse(scene); clearPlanHouse(scene); clearTercerHouse(scene); buildSegonHouse(scene); }
  else if (v === 'tercer') { clearHouse(scene); clearPlanHouse(scene); clearSegonHouse(scene); buildTercerHouse(scene); }
  else { clearPlanHouse(scene); clearSegonHouse(scene); clearTercerHouse(scene); buildHouse(scene); }
  buildPool(scene);
  buildProposta(scene);
  buildSegon(scene);
  buildDecor(scene);
  buildOverlays();
  updateSun();

  const { cut, fill } = computeVolumes();
  updateBalanceHUD(cut, fill);
  updateNormativaHUD();
}

// refresco ligero mientras se esculpe (terreno + tierras, sin recalcular todo)
function lightEdit() {
  buildTerrain(scene);
  const { cut, fill } = computeVolumes();
  updateBalanceHUD(cut, fill);
}

function compensar() {
  const H = cotaCompensacion();
  S.cota = H;
  setControl('cota', H);
  rebuild();
}

function resetAll() {
  resetState();
  resetDEM();
  if (isSculpting()) setSculpt(false);
  syncControls();
  controls.target.set(0, S.cota, 0);
  rebuild();
}

function toggleSculpt() { setSculpt(!isSculpting()); return isSculpting(); }
function restoreTopo() { resetDEM(); rebuild(); }

function capture() {
  renderer.render(scene, camera);
  const a = document.createElement('a');
  a.href = renderer.domElement.toDataURL('image/png');
  a.download = 'mi-solar.png';
  a.click();
}

// 4) panel de control + pincel de esculpido + commutador de versions
initPanel({ rebuild, updateSun, compensar, resetAll, capture, toggleSculpt, restoreTopo });
const verBtns = document.querySelectorAll('#verSeg button');
const markVer = () => verBtns.forEach(x => x.classList.toggle('on', x.dataset.v === currentVersion()));
verBtns.forEach(b => b.addEventListener('click', () => {
  switchVersion(b.dataset.v, { rebuild });
  syncControls();
  markVer();
  updatePanelVersion(currentVersion());
}));
markVer();
updatePanelVersion(currentVersion());
initSculpt({ renderer, camera, controls, onEdit: lightEdit, onEditEnd: rebuild });
initMeasure({ renderer, camera });

// 5) cámara inicial encuadrando la parcela
const span = Math.max(geo.BB.maxx - geo.BB.minx, geo.BB.maxz - geo.BB.minz);
camera.position.set(span * 0.85, S.cota + span * 0.8, span * 1.05);
controls.target.set(0, S.cota, 0);
controls.update();

// 6) primera construcción + bucle
rebuild();
function loop() {
  requestAnimationFrame(loop);
  sculptTick();
  controls.update();
  renderer.render(scene, camera);
}
loop();

window.addEventListener('resize', onResize);

// pista de gestos
const gz = document.getElementById('gesture');
gz.style.opacity = '1';
setTimeout(() => { gz.style.opacity = '0'; }, 3200);
