# MI SOLAR — contexto del proyecto (para Claude Code)

> Este archivo vive en la **raíz del repo** (`c:\mi-solar\CLAUDE.md`). Claude Code lo
> lee automáticamente y lo usa como contexto al trabajar en la app.

## 1. Qué es y para qué (objetivo real)

Herramienta 3D **personal** para que **Marc y su pareja Laura** diseñen y visualicen
su **futura vivienda** sobre su **parcela real** en **Carrer del Pilar 37B, Lliçà de
Vall** (Vallès Oriental). Sirve para **explorar, entender y decidir con criterio**
antes y durante el trabajo con el arquitecto. **No sustituye al técnico colegiado.**

Objetivos concretos:
1. Ver en 3D cómo queda la casa sobre el terreno real (exterior sobre todo; interior más adelante).
2. Entender el **movimiento de tierras** (la parcela tiene ~8 m de desnivel) y el **balance desmonte/terraplén** para controlar el coste (compensación de tierras).
3. Garantizar que cualquier diseño **respeta la normativa urbanística** (clau 3D): ocupación, edificabilidad y retranqueos.
4. Iterar la **distribución interior** de la casa (programa → planta) hasta una buena solución.
5. App **profesional y mantenible** (Vite + Three.js, modular, desplegada en Vercel) que se pueda seguir mejorando.

## 2. Datos REALES y fijos (ground-truth — NO inventar)

**Parcela** (Nota Simple, Registre Granollers-2, Finca 5612 · ref. catastral
`5849052DG3054N0001FJ`; verificado con la Consulta Descriptiva y Gráfica del Catastro):
- Figura **triangular con un lado curvo** (la calle). Superficie **821,09 m²** (Catastro: 821 m²).
- Lados rectos: **Norte 37,62 m**, **Oeste 38,28 m**. Lado calle (arco): **42,64 m**.
- Suelo **urbano**, residencial, sin edificar. **Sin cargas ni servidumbres**.

**Normativa** (clau **3D**, ciutat jardí, unifamiliar aïllada · taula **PGOU març
2025** aportada por Marc, recalculada sobre los 820,56 m² del topográfico; la fitxa
antigua decía 0,25 → 205,25):
- Ocupación máx. **20% → 164,11 m²**. Sostre máx. **0,30 m²st/m²sòl → 246,17 m²**.
- Espai lliure agrupat ≥ 35% → **287,20 m²**. Parcela mín. 600 m². Fachada mín. 18 m.
- Retranqueos: **10 m a calle**, **5 m a vecinos**.
  *(PENDIENTE: confirmar cuál lindero recto es el "fondo" si exige 10 m.)*
- Cómputo de ocupación del «Primer dibuix» (criterio de Marc, PENDIENTE de
  contrastar con el arquitecto): cerrado 100% · porche 50% · garaje abierto 0%.
- **OJO nombres de linderos:** el lado legal "Oeste" (38,28 m, el del MUR) es el
  segmento C→A de `TOPO_BOUNDARY` (su esquina de calle está a cota **148,74**); el
  "Norte" (37,49, TANCA) es A→B (esquina a ~146,6). Los nombres legales NO siguen
  la brújula de la escena — la rampa del «Primer dibuix» va por el lado del MUR.

**Programa previsto:** vivienda ~**206 m²** (al límite de edificabilidad), garaje
**39,6 m²** (en planta soterrani, aún no modelado), piscina **20 m²**.

**Topográfico:** aixecament **T-2631** (juny 2026) ya **cargado** (`src/topo.js`,
extraído del DWG oficial). Cotas reales **146,35–155,28 m** (≈ 8,9 m de desnivel); el
terreno **baja hacia la calle (SE)** y **sube hacia el fondo (NW)**. El límite de
parcela (capa PG-LP) y los **94 puntos con cota** están en coordenadas de escena
centradas en el centroide (origen UTM ETRS89 31N: X≈435791,11 Y≈4604518,91). El
topográfico mide **820,56 m²** y lados **37,49 / 38,28 m** rectos y **42,68 m** (arco de
calle) — coincide con la Nota Simple (821,09 m²) dentro de tolerancia. Convención de
ejes en la escena: **N = −z, S = +z, E = +x, O = −x** (por tanto SE = +x,+z).

## 3. Estado actual de la app

Vite + Three.js modular (ver `README.md`). **Tres versiones conmutables desde la
topbar** (persistidas en localStorage, cada una con su estado y su DEM):
- **«El meu solar»** — la escena clásica (casa L/caja, explanada editable).
- **«Primer dibuix»** — propuesta de Marc (2026-07-10): casa de **1 planta** con el
  programa real (145 m² int. + porche 20 + garaje abierto 30 + trastero 8) definida
  *data-driven* en `src/proposta/casa1p.js` (habitaciones con etiquetas de m² reales,
  cubierta ocultable), **plataforma de la casa a cota 153** + **terraza delantera a
  149** estampadas en el DEM (`src/proposta/plataforma.js` + `terreny.js`; el DEM
  baja al nivel inferior en una banda de ±0,45 m al pie de cada muro para que su
  silueta se vea limpia), **rampa de coche al 14%** por el lado del MUR («Oeste»
  legal, arranca a 148,74; a 153 el 12% no llega — necesitaría 35,5 m y hay 32;
  `src/proposta/rampa.js`) y **muros de contención ≤ 2,5 m** con abancalamiento
  automático de desmonte Y de relleno (`src/proposta/murs.js`), dibujados como
  cintas continuas con coronación (`render.js`). Sin árboles (S.showTrees).
  Ocupación desglosada 100/50/0 en el HUD. La casa va rotada −18,2° (paralela al
  MUR); el volumen de 18,6 m NO cabe entero en la zona edificable (210 m²; rectángulo
  máx. ~12×9) → el HUD marca «fora» honestamente; iterar forma con el arquitecto.
- **«Segon dibuix» (Proposta Soterrani Unificat)** — Marc, 2026-07-11 (`src/proposta/segon/`):
  plataforma ÚNICA a **150** hasta el límite, con **muro frontal unificado continuo
  147→150** (1,2–3,3 m; supera los 2,5 — decisión explícita de Marc, pendiente
  ordenanza); acceso rodado corto por la esquina C (148,7→150, ≈12 % en 12 m, con
  puerta en el muro); **casa modular blanca de 2 plantas** 12,6×8,4 (soterrani
  d'entrada a 150 con puerta de garaje + puerta independiente, planta de vida a
  153 con panel de listones de madera + vidriera con cortinas), escalera exterior
  150→153, coche blanco, jardín trasero a 153, piscina a 152 con tarima, palmeras,
  helechos y gandules. **Plenamente normativa: ocupación 106 m² (13 %), sostre
  212 ≤ 246, volumen DINS de la zona edificable (rot −12°).** Muros interiores
  ≤ 2,5 m abancalados como siempre.
- **«Tercer dibuix»** — Marc, 2026-07-12 (`src/proposta/tercer/casa3.js`): el Primer
  dibuix a **2 plantas**. PB en **L** a 153 (~190,5 m² cerrados) con **garaje 30 y
  trastero 8 INTEGRADOS en el volumen** (puerta seccional hacia la rampa, que se
  mantiene al 14%), el despacho sube a **P1** como estudio/hab. extra (~13) + 3r baño
  (~5) sobre la caja de escalera; el resto de la cubierta es **terraza solárium-gimnasio**
  (~212 m², barandilla de vidrio) y la losa **vuela 2,5 m sobre toda la fachada sur**
  haciendo de porche cubierto (imagen de referencia de Marc). Terreno/rampa/muros
  REUTILIZADOS del Primer (`APPLY.tercer = applyPrimerTerrain`; `buildProposta` se
  activa vía `S.rampaOn`). **Ocupación ~214 > 164,11 y volumen «fora» — decisión
  explícita de Marc (el HUD lo marca en rojo honestamente); sostre 215 ≤ 246 ✓.**
  El único totalmente normativo sigue siendo el Segon dibuix.

Incluye:
- Parcela reconstruida con su **forma real** (polígono triangular, lado calle curvo).
- Terreno como **malla de alturas editable (DEM)** en cotas absolutas (146,35–155,28 m):
  `geo.DEM` es la rejilla; `heightAt()` la lee por interpolación bilineal y
  `baseHeightAt()` da el terreno ORIGINAL (referencia del movimiento de tierras). El
  DEM se siembra con **IDW LOCAL de 10 vecinos** (`src/interp.js` — la IDW global
  suavizaba hasta ~0,8 m) sobre los **94 puntos con cota REALES del topográfico T-2631**
  (`TOPO_POINTS` en `src/topo.js`, vía `seedPoints()` en `terrain.js`). Material tipo
  césped que asoma como tierra en las pendientes; malla coloreada por desmonte (rojo)
  / terraplén (azul). El material del terreno es **DoubleSide** (necesario para que el
  raycast del pincel impacte; las caras tienen winding hacia abajo).
- **Esculpir terreno (pincel):** modo activable (`sculpt.js`) que, con OrbitControls
  desactivado, sube/baja/aplana el DEM bajo el cursor (radio e intensidad ajustables).
  Para modelar sótano/garaje enterrado, rampa desde la calle, taludes… "Restaurar
  topografía" vuelve al terreno sembrado (`resetDEM`).
- **Valoración del movimiento de tierras:** `computeVolumes()` compara el terreno FINAL
  (explanada a cota + DEM esculpido) contra el ORIGINAL en toda la parcela → desmonte
  (excavar) / terraplén (aportar). El panel muestra **balance neto, camiones y coste €**
  (tarifas €/m³ editables) y permite **guardar y comparar escenarios A/B**.
- **Explanada** editable (cota, posición, margen) y **casa** volumétrica: forma **L
  abierta al SE** o **caja/cuadrado** (toggle), medidas, plantas, cubierta. La casa por
  defecto cumple edificabilidad (~202 m² de techo, < 205).
- **Piscina** (~20 m²) editable en el jardín SE.
- Capas informativas activables desde el cuadro **PARCELA · FINCA 5612** (toggles):
  **curvas de nivel** (cada 1 m, con cota), **lados rectos** y **lado calle** con su longitud.
- **Puntos cardinales** N/S/E/O en los bordes + flecha Norte. Árboles perimetrales y calle.
- **Sol/sombras** y cámara **OrbitControls** (ratón + táctil).
- Cálculo **orientativo** de desmonte/terraplén + botón "**buscar cota que compensa**".
- **Zona edificable** (retranqueos) + control en vivo de **ocupación / edificabilidad / dins-fora**.
- Export/Import de configuración (JSON) y captura PNG.

Datos de la parcela aislados en `src/state.js` (`PARCELA`, `NORM`, `COTA_BASE`, `DEFAULTS`).

**Módulos:** `state.js` (datos+estado) · `parcela.js` (geometría/retranqueos) ·
`terrain.js` (relieve+color) · `earthworks.js` (volúmenes) · `buildings.js`
(explanada/casa/piscina) · `decor.js` (contorno/calle/árboles/cardinales) ·
`overlays.js` (curvas de nivel + resaltados toggleables) · `scene.js` (Three.js) ·
`ui.js` (panel/HUD) · `main.js` (orquestación) · `topo.js` (datos REALES del
topográfico T-2631: límite de parcela + 94 puntos con cota, extraídos del DWG) ·
`interp.js` (IDW local) · `versions.js` (conmutador + presets por versión) ·
`proposta/` (Primer dibuix: `casa1p.js` habitaciones data-driven, `rampa.js`,
`plataforma.js`, `terreny.js` estampado del DEM, `murs.js`, `normativa.js` cómputo
100/50/0, `render.js`). **Tests:** vitest en `tests/` (`npm test`) — geometría pura
(rampa, muros, plataforma, programa de la casa, normativa, interpolación).

## 4. Principios / reglas de trabajo

- **Nunca inventar valores legales ni de la parcela.** Usar los datos de la sección 2;
  si falta un dato, dejarlo **editable / marcado como pendiente**, no rellenarlo a ojo.
- Las cifras de tierras son **orientativas**; el dato fiable saldrá del topográfico / proyecto técnico.
- Mantener el **código modular** y los datos de la parcela centralizados en `src/state.js`.
- UI en **español/catalán**; respetar la estética actual (tema gráfico tipo instrumento topográfico,
  acento teal, desmonte rojo / terraplén azul / zona edificable ámbar).
- Funcionar bien en **móvil** (controles táctiles, panel inferior).

## 5. Roadmap (mejoras buscadas, por prioridad)

1. ~~**Curvas de nivel reales**~~ ✅ **HECHO:** el topográfico T-2631 está cargado
   (`src/topo.js`) — límite de parcela real + DEM sembrado con 94 puntos con cota
   reales. *Pendiente opcional:* usar las polilíneas de curvas (capas CV/CVD del DWG)
   directamente en vez de derivarlas del DEM, para curvas aún más fieles.
2. **Distribución interior** 🔶 *iniciada*: el «Primer dibuix» ya tiene la planta 1P
   data-driven con el programa real de Marc (iterar habitaciones/forma visualmente).
   *Hallazgo importante:* la zona edificable son **210 m²** (rectángulo máx. ~12×9 m):
   el programa de 145 m² int. en 1 planta NO cabe como volumen compacto → hará falta
   forma escalonada/L (como el croquis del arquitecto) o recortar programa.
3. **Garaje soterrani (39,6 m²)** y mejores **renders exteriores** (materiales, acceso, escalinata).
4. **Confirmar y afinar retranqueos** por lindero.

## 6. Cómo ejecutar

```bash
npm install
npm run dev      # servidor local de desarrollo (Vite)
npm run build    # build de producción → dist/
npm run preview  # previsualizar el build
```
Despliegue en **Vercel** (config en `vercel.json`).

---
*Datos tomados de la Nota Simple (Registre de la Propietat de Granollers-2) y de la
Consulta Descriptiva y Gráfica del Catastro.*
