// Panel de control (drawer), tarjetas informativas, HUD de tierras y normativa,
// y export/import de la configuración.
import { S, NORM, PARCELA, geo, DEFAULTS, scenarios } from './state.js';
import { inPoly } from './parcela.js';
import { currentVersion, applyVersionTerrain } from './versions.js';
import { planFootprints, planOutlineScene } from './proposta/casa1p.js';
import { segonFootprints, segonOutlineScene } from './proposta/segon/casa2p.js';
import { tercerFootprints, tercerOutlineScene } from './proposta/tercer/casa3.js';
import { ocupacioDesglossada } from './proposta/normativa.js';

const GROUPS = [
  { title: 'Esculpir terreno (pincel)', items: [
    { id: 'brushMode', seg: [['raise', 'Subir'], ['lower', 'Bajar'], ['flat', 'Aplanar']], label: 'Pincel', live: true },
    { id: 'brushR', label: 'Radio del pincel', min: 1.5, max: 12, step: 0.5, unit: 'm', live: true },
    { id: 'brushStrength', label: 'Intensidad', min: 0.05, max: 1, step: 0.05, unit: 'm', live: true },
  ] },
  { title: 'Retranqueos (normativa)', items: [
    { id: 'sbCarrer', label: 'A la calle / frente', min: 0, max: 15, step: 0.5, unit: 'm' },
    { id: 'sbNord', label: 'Lindar Norte (veí 39)', min: 0, max: 15, step: 0.5, unit: 'm' },
    { id: 'sbOest', label: 'Lindar Oeste (veí 37)', min: 0, max: 15, step: 0.5, unit: 'm' },
  ] },
  { title: 'Explanada (cota)', items: [
    { id: 'cota', label: 'Cota de la plataforma', min: 140, max: 160, step: 0.1, unit: 'm', btn: 'compensar' },
    { id: 'margen', label: 'Margen alrededor de la casa', min: 0, max: 8, step: 0.5, unit: 'm' },
    { id: 'posX', label: 'Posición ←→ (E-O)', min: -22, max: 22, step: 0.5, unit: 'm' },
    { id: 'posZ', label: 'Posición ↑↓ (N-S)', min: -22, max: 22, step: 0.5, unit: 'm' },
  ] },
  { title: 'Casa', items: [
    { id: 'shape', seg: [['L', 'L'], ['box', 'Caja']], label: 'Forma (L abre al SE)' },
    { id: 'notch', label: 'Tamaño de la muesca de la L', min: 0.2, max: 0.55, step: 0.05, unit: '' },
    { id: 'fW', label: 'Ancho de la casa', min: 3, max: 28, step: 0.5, unit: 'm' },
    { id: 'fD', label: 'Fondo de la casa', min: 3, max: 28, step: 0.5, unit: 'm' },
    { id: 'plantas', label: 'Plantas (sobre rasante)', min: 1, max: 4, step: 1, unit: '' },
    { id: 'altPlanta', label: 'Altura por planta', min: 2.2, max: 3.6, step: 0.1, unit: 'm' },
    { id: 'roof', seg: [['gable', 'Dos aguas'], ['flat', 'Plana']], label: 'Cubierta' },
    { id: 'roofH', label: 'Altura cubierta', min: 0.8, max: 4, step: 0.1, unit: 'm' },
  ] },
  { title: 'Piscina (jardín SE)', items: [
    { id: 'pool', seg: [['on', 'Sí'], ['off', 'No']], label: 'Mostrar piscina' },
    { id: 'poolW', label: 'Ancho piscina', min: 2, max: 10, step: 0.5, unit: 'm' },
    { id: 'poolD', label: 'Largo piscina', min: 2, max: 10, step: 0.5, unit: 'm' },
    { id: 'poolX', label: 'Posición piscina ←→', min: -22, max: 22, step: 0.5, unit: 'm' },
    { id: 'poolZ', label: 'Posición piscina ↑↓', min: -22, max: 22, step: 0.5, unit: 'm' },
  ] },
  { title: 'Costes del movimiento de tierras (€/m³)', items: [
    { id: 'cExc', label: 'Excavación (desmonte)', min: 2, max: 30, step: 0.5, unit: '€', valOnly: true },
    { id: 'cFill', label: 'Relleno (terraplén)', min: 2, max: 30, step: 0.5, unit: '€', valOnly: true },
    { id: 'cTrans', label: 'Transporte/vertedero (neto)', min: 0, max: 30, step: 0.5, unit: '€', valOnly: true },
    { id: 'truckCap', label: 'Capacidad por camión', min: 4, max: 20, step: 1, unit: 'm³', valOnly: true },
  ] },
  { title: 'Sol', items: [
    { id: 'solAz', label: 'Orientación del sol', min: 0, max: 360, step: 1, unit: '°', sun: true },
    { id: 'solAlt', label: 'Altura del sol', min: 5, max: 88, step: 1, unit: '°', sun: true },
  ] },
  { title: 'Rampa i terrasses (1r/3r dibuix)', ver: 'primer tercer', items: [
    { id: 'rampaPend', label: 'Pendent de la rampa', min: 8, max: 18, step: 0.5, unit: '%' },
    { id: 'rampaAmple', label: 'Amplada de la rampa', min: 2.8, max: 4.5, step: 0.1, unit: 'm' },
    { id: 'cotaFront', label: 'Cota terrassa davant', min: 146, max: 152, step: 0.5, unit: 'm' },
  ] },
  { title: 'Proposta (1r/3r dibuix)', ver: 'primer tercer', items: [
    { id: 'showRoof', seg: [['on', 'Coberta'], ['off', 'Interior']], label: 'Veure coberta o interior' },
    { id: 'showRooms', seg: [['on', 'Sí'], ['off', 'No']], label: 'Etiquetes de peces' },
  ] },
];

const refs = {};
let lastCut = 0, lastFill = 0;   // últimos volúmenes (para recalcular coste sin rehacer geometría)

const eur = v => Math.round(v).toLocaleString('es-ES') + ' €';
const m3 = v => Math.round(v).toLocaleString('es-ES') + ' m³';

// balance neto, camiones y coste a partir de los volúmenes y las tarifas
export function updateValuation() {
  const cut = lastCut, fill = lastFill, net = cut - fill;
  const cost = cut * S.cExc + fill * S.cFill + Math.abs(net) * S.cTrans;
  const trucks = Math.ceil(Math.abs(net) / Math.max(1, S.truckCap));
  const n = document.getElementById('netTxt');
  if (n) {
    n.textContent = Math.abs(net) < 1 ? '≈ compensado' : (net > 0 ? 'sobran ' + m3(net) : 'faltan ' + m3(-net));
    n.style.color = Math.abs(net) < Math.max(cut, fill, 1) * 0.08 ? 'var(--ok)' : (net > 0 ? 'var(--cut)' : 'var(--fill)');
  }
  const t = document.getElementById('truckTxt'); if (t) t.textContent = trucks + (net > 0 ? ' (a retirar)' : net < 0 ? ' (a aportar)' : '');
  const c = document.getElementById('costTxt'); if (c) c.textContent = eur(cost);
  return { cut, fill, net, cost, trucks };
}

function saveScenario(key) {
  scenarios[key] = { cota: S.cota, ...updateValuation() };
  renderScenarios();
}

function renderScenarios() {
  const out = document.getElementById('scenOut'); if (!out) return;
  const row = (k, s) => s ? `<div class="pr"><span>${k} · cota ${s.cota.toFixed(1)} m</span><b>${eur(s.cost)}</b></div>
    <div class="pr sub"><span>neto ${s.net > 0 ? '+' : ''}${m3(s.net)}</span><span>${Math.ceil(Math.abs(s.net) / Math.max(1, S.truckCap))} camiones</span></div>` : '';
  let html = row('A', scenarios.A) + row('B', scenarios.B);
  if (scenarios.A && scenarios.B) {
    const d = scenarios.B.cost - scenarios.A.cost;
    html += `<div class="pr diff"><span>Diferencia B − A</span><b>${d >= 0 ? '+' : ''}${eur(d)}</b></div>`;
  }
  out.innerHTML = html;
}

export function initPanel({ rebuild, updateSun, compensar, resetAll, capture, toggleSculpt, restoreTopo }) {
  const cont = document.getElementById('controls');
  const refreshVal = () => updateValuation();

  const card1 = document.createElement('div'); card1.className = 'pcard';
  const tg = (key, name, val) => `<div class="pr tog ${S[key] ? 'on' : ''}" data-key="${key}"><span><i class="eye"></i>${name}</span><b>${val}</b></div>`;
  card1.innerHTML = `<div class="pt">PARCELA · FINCA 5612</div>
    <div class="pr"><span>Superficie</span><b id="pArea">${PARCELA.area.toFixed(2).replace('.', ',')} m²</b></div>
    ${tg('showEdges', 'Lados rectos', PARCELA.Lnorte.toFixed(2).replace('.', ',') + ' · ' + PARCELA.Loeste.toFixed(2).replace('.', ',') + ' m')}
    ${tg('showStreet', 'Lado calle (curvo)', PARCELA.Lcalle.toFixed(2).replace('.', ',') + ' m')}
    ${tg('showContours', 'Desnivel · curvas', '~146–155 m')}
    <div class="note">Toca las filas con ojo para mostrar/ocultar esa capa en el 3D. Forma REAL del topográfico T-2631; el desnivel sale de sus 94 puntos con cota (~9 m).</div>`;
  cont.appendChild(card1);
  card1.querySelectorAll('.pr.tog').forEach(row => row.addEventListener('click', () => {
    const k = row.dataset.key; S[k] = !S[k]; row.classList.toggle('on', S[k]); rebuild();
  }));

  const card2 = document.createElement('div'); card2.className = 'pcard';
  card2.innerHTML = `<div class="pt amber">NORMATIVA · CLAU 3D (ciutat jardí)</div>
    <div class="pr"><span>Ocupació màx.</span><b>20% · 164,11 m²</b></div>
    <div class="pr"><span>Sostre màx. (0,30)</span><b>246,17 m²</b></div>
    <div class="pr"><span>Parcel·la mín.</span><b>600 m²</b></div>
    <div class="note">Retranqueos editables abajo. La fitxa indica 10 m a calle y 5 m a vecinos; confirma cuál lindero recto es el "fondo" si exige 10 m.</div>`;
  cont.appendChild(card2);

  GROUPS.forEach(g => {
    const gd = document.createElement('div'); gd.className = 'group';
    gd.dataset.ver = g.ver || 'all';
    gd.innerHTML = `<div class="gtitle"><span class="bar-i"></span>${g.title}</div>`;
    g.items.forEach(it => {
      if (it.seg) {
        const wrap = document.createElement('div'); wrap.className = 'ctrl';
        wrap.innerHTML = `<div class="row"><span class="lbl">${it.label}</span></div>
          <div class="seg" id="seg_${it.id}">${it.seg.map(o => `<button data-v="${o[0]}" class="${S[it.id] === o[0] ? 'on' : ''}">${o[1]}</button>`).join('')}</div>`;
        gd.appendChild(wrap);
        wrap.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
          S[it.id] = b.dataset.v;
          wrap.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === S[it.id]));
          if (!it.live) rebuild();
        }));
        refs[it.id] = { seg: wrap };
        return;
      }
      const wrap = document.createElement('div'); wrap.className = 'ctrl';
      const fmt = v => (it.step < 1 ? (+v).toFixed(1) : (+v).toFixed(0));
      wrap.innerHTML = `<div class="row"><span class="lbl">${it.label}</span><span class="val" id="v_${it.id}">${fmt(S[it.id])}${it.unit ? (' ' + it.unit) : ''}</span></div>
        <input type="range" id="r_${it.id}" min="${it.min}" max="${it.max}" step="${it.step}" value="${S[it.id]}">
        ${it.btn === 'compensar' ? `<button class="chipbtn" id="btnComp" style="margin-top:11px"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 7l3-3M4 7l3 3"/><path d="M20 17H4m16 0l-3-3m3 3l-3 3"/></svg>Buscar cota que compensa tierras</button><div class="hint">Iguala desmonte y terraplén: reutilizas la tierra y te ahorras transporte y vertedero.</div>` : ''}`;
      gd.appendChild(wrap);
      const inp = wrap.querySelector(`#r_${it.id}`), lab = wrap.querySelector(`#v_${it.id}`);
      refs[it.id] = { inp, lab, fmt, unit: it.unit };
      inp.addEventListener('input', () => {
        S[it.id] = parseFloat(inp.value);
        lab.textContent = fmt(inp.value) + (it.unit ? (' ' + it.unit) : '');
        if (it.sun) updateSun();
        else if (it.valOnly) refreshVal();
        else if (!it.live) {
          // a les propostes, rampa i cotes reestampen el terreny al DEM
          if (currentVersion() !== 'solar' && (it.id.startsWith('rampa') || it.id === 'cota' || it.id === 'cotaFront')) applyVersionTerrain();
          rebuild();
        }
      });
    });
    cont.appendChild(gd);
  });

  document.getElementById('btnComp').addEventListener('click', compensar);

  // --- tarjeta de esculpido (activar pincel / restaurar) ---
  const cardS = document.createElement('div'); cardS.className = 'pcard';
  cardS.innerHTML = `<div class="pt">ESCULPIR TERRENO</div>
    <button class="chipbtn" id="btnSculpt">Activar pincel</button>
    <button class="iconbtn" id="btnRestore" style="width:100%;margin-top:8px">Restaurar topografía</button>
    <div class="note">Activa el pincel y arrastra sobre el terreno para subir/bajar/aplanar (modela el sótano, una rampa desde la calle, taludes…). Mientras está activo la cámara no gira.</div>`;
  cont.appendChild(cardS);
  const btnSculpt = cardS.querySelector('#btnSculpt');
  btnSculpt.addEventListener('click', () => {
    const on = toggleSculpt();
    btnSculpt.classList.toggle('on', on);
    btnSculpt.textContent = on ? 'Pincel activo · tocar para salir' : 'Activar pincel';
  });
  cardS.querySelector('#btnRestore').addEventListener('click', restoreTopo);

  // --- tarjeta de valoración + escenarios A/B ---
  const cardV = document.createElement('div'); cardV.className = 'pcard';
  cardV.innerHTML = `<div class="pt">MOVIMIENTO DE TIERRAS</div>
    <div class="pr"><span>Balance neto</span><b id="netTxt">—</b></div>
    <div class="pr"><span>Camiones (aprox.)</span><b id="truckTxt">—</b></div>
    <div class="pr"><span>Coste estimado</span><b id="costTxt">—</b></div>
    <div style="display:flex;gap:8px;margin-top:10px">
      <button class="iconbtn" id="saveA" style="flex:1">Guardar A</button>
      <button class="iconbtn" id="saveB" style="flex:1">Guardar B</button>
    </div>
    <div class="scen" id="scenOut"></div>
    <div class="note">Guarda escenarios (p. ej. A = plataforma única, B = con sótano a 147) y compáralos. Tarifas €/m³ editables abajo.</div>`;
  cont.appendChild(cardV);
  cardV.querySelector('#saveA').addEventListener('click', () => saveScenario('A'));
  cardV.querySelector('#saveB').addEventListener('click', () => saveScenario('B'));

  // drawer
  const drawer = document.getElementById('drawer'), scrim = document.getElementById('scrim');
  document.getElementById('btnOpen').addEventListener('click', () => { drawer.classList.add('open'); scrim.classList.add('open'); });
  const closeD = () => { drawer.classList.remove('open'); scrim.classList.remove('open'); };
  document.getElementById('btnClose').addEventListener('click', closeD);
  scrim.addEventListener('click', closeD);

  // botones
  document.getElementById('btnReset').addEventListener('click', resetAll);
  document.getElementById('btnShot').addEventListener('click', capture);

  // export / import
  document.getElementById('btnExport').addEventListener('click', () => {
    const b = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'mi-solar-config.json'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  const fileIn = document.getElementById('fileIn');
  document.getElementById('btnImport').addEventListener('click', () => fileIn.click());
  fileIn.addEventListener('change', e => {
    const f = e.target.files[0]; if (!f) return; const rd = new FileReader();
    rd.onload = () => { try { Object.assign(S, DEFAULTS, JSON.parse(rd.result)); syncControls(); rebuild(); } catch (err) { alert('No se pudo leer el archivo.'); } };
    rd.readAsText(f); fileIn.value = '';
  });
}

export function setControl(id, val) {
  const r = refs[id]; if (!r || !r.inp) return;
  r.inp.value = val; r.lab.textContent = r.fmt(val) + (r.unit ? (' ' + r.unit) : '');
}

export function syncControls() {
  Object.keys(refs).forEach(id => {
    const r = refs[id]; if (!r) return;
    if (r.seg) { r.seg.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.v === S[id])); }
    else { r.inp.value = S[id]; r.lab.textContent = r.fmt(S[id]) + (r.unit ? (' ' + r.unit) : ''); }
  });
}

export function updateBalanceHUD(cut, fill) {
  document.getElementById('cutVal').textContent = Math.round(cut);
  document.getElementById('fillVal').textContent = Math.round(fill);
  const tot = cut + fill || 1;
  document.getElementById('segCut').style.width = (cut / tot * 100) + '%';
  document.getElementById('segFill').style.width = (fill / tot * 100) + '%';
  const net = cut - fill, big = Math.max(cut, fill, 1), st = document.getElementById('balState');
  if (Math.abs(net) < big * 0.08) { st.textContent = '✓ compensado'; st.style.color = 'var(--ok)'; }
  else if (net > 0) { st.textContent = 'sobran ' + Math.round(net) + ' m³'; st.style.color = 'var(--cut)'; }
  else { st.textContent = 'faltan ' + Math.round(-net) + ' m³'; st.style.color = 'var(--fill)'; }
  lastCut = cut; lastFill = fill;
  updateValuation();
}

// mostrar només els grups del panell que pertoquen a la versió activa
export function updatePanelVersion(v) {
  document.querySelectorAll('#controls .group').forEach(g => {
    g.style.display = (g.dataset.ver === 'all' || g.dataset.ver.split(' ').includes(v)) ? '' : 'none';
  });
}

export function updateNormativaHUD() {
  if (currentVersion() === 'segon') {
    // Proposta Soterrani Unificat: pavelló d'1 planta a 150 + porxo (50%);
    // el garatge al mur frontal es considera soterrat sota la plataforma i
    // no computa (criteri Marc, pendent arquitecte).
    const okC = 'var(--ok)', bad = 'var(--cut)';
    const fp = segonFootprints();
    const oc = ocupacioDesglossada(fp);
    const o = document.getElementById('ocupTxt');
    o.textContent = `${Math.round(oc.total)} m² (${Math.round(oc.tancat)}+${Math.round(oc.porxo50)}+0) · ${oc.pct.toFixed(0)}%`;
    o.style.color = oc.dins ? okC : bad;
    o.title = 'tancat 100% + porxo 50% + garatge soterrat 0% (criteri pendent de confirmar)';
    const e = document.getElementById('edifTxt');
    const sostre = fp.tancat;
    e.textContent = Math.round(sostre) + ' m² (1 pl.)';
    e.style.color = sostre <= NORM.edifMax + 0.5 ? okC : bad;
    const dins = geo.ENV.length >= 3 && segonOutlineScene().every(p => inPoly(geo.ENV, p.x, p.z));
    const v = document.getElementById('envTxt');
    v.textContent = dins ? '✓ dins' : '⚠ fora'; v.style.color = dins ? okC : bad;
    return;
  }
  if (currentVersion() === 'tercer') {
    // 2 plantes amb garatge DINS del volum: ocupació fora de norma per
    // decisió explícita de Marc (2026-07-12) — es mostra honestament.
    const okC = 'var(--ok)', bad = 'var(--cut)';
    const fp = tercerFootprints();
    const oc = ocupacioDesglossada({ tancat: fp.tancat, porxo: fp.voladis, garatge: 0 });
    const o = document.getElementById('ocupTxt');
    o.textContent = `${Math.round(oc.total)} m² (${Math.round(oc.tancat)}+${Math.round(oc.porxo50)}+0) · ${oc.pct.toFixed(0)}%`;
    o.style.color = oc.dins ? okC : bad;
    o.title = "tancat 100% (garatge i traster inclosos) + voladís 50% — supera el màxim: iterar amb l'arquitecte";
    const e = document.getElementById('edifTxt');
    const sostre = fp.tancat + fp.p1;
    e.textContent = Math.round(sostre) + ' m² (2 pl.)';
    e.style.color = sostre <= NORM.edifMax + 0.5 ? okC : bad;
    const dins = geo.ENV.length >= 3 && tercerOutlineScene().every(p => inPoly(geo.ENV, p.x, p.z));
    const v = document.getElementById('envTxt');
    v.textContent = dins ? '✓ dins' : '⚠ fora'; v.style.color = dins ? okC : bad;
    return;
  }
  if (currentVersion() === 'primer') {
    // proposta 1 planta: ocupació desglossada 100/50/0 (criteri Marc,
    // pendent de contrastar amb l'arquitecte) + sostre = petjada tancada
    const okC = 'var(--ok)', bad = 'var(--cut)';
    const fp = planFootprints();
    const oc = ocupacioDesglossada(fp);
    const o = document.getElementById('ocupTxt');
    o.textContent = `${Math.round(oc.total)} m² (${Math.round(oc.tancat)}+${Math.round(oc.porxo50)}+0) · ${oc.pct.toFixed(0)}%`;
    o.style.color = oc.dins ? okC : bad;
    o.title = 'tancat 100% + porxo 50% + garatge obert 0% (criteri pendent de confirmar)';
    const e = document.getElementById('edifTxt');
    e.textContent = Math.round(fp.tancat) + ' m²';
    e.style.color = fp.tancat <= NORM.edifMax + 0.5 ? okC : bad;
    const dins = geo.ENV.length >= 3 && planOutlineScene().every(p => inPoly(geo.ENV, p.x, p.z));
    const v = document.getElementById('envTxt');
    v.textContent = dins ? '✓ dins' : '⚠ fora'; v.style.color = dins ? okC : bad;
    return;
  }
  // huella real: la L descuenta la muesca de la esquina SE
  const foot = S.fW * S.fD * (S.shape === 'L' ? (1 - S.notch * S.notch) : 1);
  const ocupP = foot / NORM.areaSolar * 100, edif = foot * S.plantas;
  const okC = 'var(--ok)', bad = 'var(--cut)';
  const o = document.getElementById('ocupTxt'); o.textContent = Math.round(foot) + ' m² · ' + ocupP.toFixed(0) + '%'; o.style.color = ocupP <= NORM.ocupPct ? okC : bad;
  const e = document.getElementById('edifTxt'); e.textContent = Math.round(edif) + ' m²'; e.style.color = edif <= NORM.edifMax + 0.5 ? okC : bad;
  let inside = geo.ENV.length >= 3;
  if (inside) {
    const hw = S.fW / 2, hd = S.fD / 2;
    let local;
    if (S.shape === 'L') {
      const nx = S.fW * S.notch, nz = S.fD * S.notch;   // muesca en la esquina SE (+x,+z)
      local = [[-hw, -hd], [hw, -hd], [hw, hd - nz], [hw - nx, hd - nz], [hw - nx, hd], [-hw, hd]];
    } else {
      local = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
    }
    inside = local.every(p => inPoly(geo.ENV, S.posX + p[0], S.posZ + p[1]));
  }
  const v = document.getElementById('envTxt'); v.textContent = inside ? '✓ dins' : '⚠ fora'; v.style.color = inside ? okC : bad;
}
