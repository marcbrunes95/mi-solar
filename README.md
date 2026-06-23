# MI SOLAR — visor 3D del terreno

Visor interactivo del solar de **Carrer del Pilar 37B, Lliçà de Vall** (Finca 5612 ·
ref. catastral `5849052DG3054N0001FJ`): parcela real, movimiento de tierras
(desmonte / terraplén) y control de normativa (clau 3D · ciutat jardí).

Stack: **Vite + Three.js** (sin framework), JavaScript modular.

---

## Requisitos

- **Node.js 18 o superior** (incluye `npm`). Comprueba con `node -v`.

## Arrancar en local

```bash
npm install      # instala dependencias (solo la primera vez)
npm run dev      # abre http://localhost:5173
```

Cualquier cambio en `src/` se recarga al instante (hot reload).

## Compilar para producción

```bash
npm run build    # genera la carpeta dist/
npm run preview  # sirve el build para comprobarlo en local
```

## Desplegar en Vercel

1. Sube el proyecto a un repositorio de GitHub (`git init`, commit, push).
2. En Vercel: **Add New → Project → Import** ese repo.
3. Vercel detecta **Vite** automáticamente (build `npm run build`, salida `dist`).
   El `vercel.json` ya lo deja fijado.
4. Deploy. Tendrás una URL pública, como con *Llissa d'Or*.

> Alternativa rápida sin repo: instala la CLI (`npm i -g vercel`) y ejecuta
> `vercel` en la carpeta del proyecto.

---

## Cómo se usa el visor

- **Girar / zoom / mover:** arrastrar (un dedo), rueda o pellizco, dos dedos para
  desplazar. Botón **Ajustes** para todos los controles.
- **Balance de tierras** (abajo a la izquierda): m³ de desmonte y terraplén bajo la
  explanada, y si quedan compensados.
- Botón **"Buscar cota que compensa tierras"**: pone la explanada a la cota donde
  desmonte ≈ terraplén (reaprovechas la tierra, ahorras transporte y vertedero).
- **Control de normativa:** ocupación (máx. 20 % / 164 m²), edificabilidad
  (máx. 205 m²) y si la casa queda dentro de la zona edificable (retranqueos).
- **PNG**: guarda la vista actual. **Exportar/Importar JSON**: guarda y recupera una
  configuración.

---

## Estructura

```
mi-solar/
├── index.html            # maquetación estática (topbar, HUD, panel)
├── vite.config.js
├── vercel.json
└── src/
    ├── main.js           # punto de entrada: orquesta todo + bucle de render
    ├── style.css         # estilos de la interfaz
    ├── state.js          # DATOS de la parcela + normativa + ajustes editables
    ├── parcela.js        # polígono real, tests punto-en-polígono, zona edificable
    ├── scene.js          # renderer, cámara (OrbitControls), luces, sol, cielo
    ├── terrain.js        # altura del terreno + malla coloreada desmonte/terraplén
    ├── buildings.js      # explanada (plataforma) + volumen de la casa
    ├── decor.js          # contorno, zona edificable, calle y flecha Norte
    ├── earthworks.js     # cálculo de volúmenes + cota de compensación
    └── ui.js             # panel de ajustes, tarjetas, HUD, export/import
```

### Dónde tocar cada cosa

| Quiero cambiar… | Archivo |
| --- | --- |
| Medidas o forma de la parcela | `src/state.js` (`PARCELA`) y `src/parcela.js` |
| Valores de normativa (ocupación, edificabilidad, retranqueos) | `src/state.js` (`NORM`, `DEFAULTS`) |
| Cómo se ve / mueve el terreno | `src/terrain.js` |
| La casa (geometría, ventanas, cubierta) | `src/buildings.js` |
| Cálculo de m³ de tierras | `src/earthworks.js` |
| Controles del panel | `src/ui.js` |

---

## Pendiente / próximos pasos

- **Curvas de nivel exactas:** hoy el desnivel (~8 m, cotas ~146–154) se modela con
  una pendiente ajustable. Para una superficie fiel habría que cargar las cotas
  reales del topográfico (o las coordenadas UTM del Catastro).
- **Confirmar retranqueos:** la fitxa indica 10 m a calle y 5 m a vecinos; falta
  decidir cuál lindero recto es el "fondo" si exige 10 m. Editable en el panel.
- **Distribución interior** de la vivienda (programa → planta).

---

*Datos de la parcela tomados de la Nota Simple (Registre de la Propietat de
Granollers-2) y de la Consulta Catastral. Las cifras de tierras son orientativas;
no sustituyen al proyecto de un técnico colegiado.*
