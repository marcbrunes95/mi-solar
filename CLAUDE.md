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

**Normativa** (Fitxa Urbanística · clau **3D**, ciutat jardí, unifamiliar aïllada,
Pla "Can Gordé"):
- Ocupación máx. **20% → 164 m²**. Edificabilidad **0,25 m²st/m²sòl → 205,25 m²**.
- Parcela mín. 600 m². Fachada mín. 18 m. Espai lliure ≥ 35%.
- Retranqueos: **10 m a calle**, **5 m a vecinos**.
  *(PENDIENTE: confirmar cuál lindero recto es el "fondo" si exige 10 m.)*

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

Vite + Three.js modular (ver `README.md`). Incluye:
- Parcela reconstruida con su **forma real** (polígono triangular, lado calle curvo).
- Terreno como **malla de alturas editable (DEM)** en cotas absolutas (146,35–155,28 m):
  `geo.DEM` es la rejilla; `heightAt()` la lee por interpolación bilineal y
  `baseHeightAt()` da el terreno ORIGINAL (referencia del movimiento de tierras). El
  DEM se siembra (IDW) con los **94 puntos con cota REALES del topográfico T-2631**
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
topográfico T-2631: límite de parcela + 94 puntos con cota, extraídos del DWG).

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
2. **Distribución interior:** a partir del programa (nº dormitorios, baños, cocina abierta/cerrada,
   despacho, garaje, orientaciones preferidas), proponer una **planta** que respete los ~206 m²
   y la zona edificable.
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
