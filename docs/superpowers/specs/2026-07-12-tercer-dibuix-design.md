# Spec — «Tercer dibuix» (casa 2 plantes amb garatge integrat i voladís-porxo)

**Data:** 2026-07-12 · **Autor del disseny:** Marc (validat en conversa) · **Base:** Primer dibuix

## 1. Objectiu

Quarta versió commutable de l'app: el Primer dibuix evolucionat a **2 plantes**, amb
el **garatge (30 m²) i el traster (8 m²) integrats dins del volum tancat de PB**, una
**P1 petita** (estudi/habitació extra + 3r bany) amb **gran terrassa solàrium-gimnàs**,
i un **voladís de 2,5 m a tota la façana sud** que fa de porxo cobert (imatge de
referència de Marc: llosa superior que tapa part de la planta baixa).

**Decisió explícita de Marc:** el garatge va a PB **encara que l'ocupació superi el
màxim** (214 > 164,11) i el volum no capiga dins la zona edificable — el HUD ho ha de
mostrar honestament en vermell, com fa el Primer dibuix. És una proposta per iterar
amb l'arquitecte, no per complir. (L'alternativa normativa — garatge semisoterrani —
es va presentar i es va descartar.)

## 2. Nivells i terreny (idèntics al Primer dibuix — REUTILITZAR)

- Casa a cota **153**, terrassa davantera a **149** (`S.cota`, `S.cotaFront`).
- **Rampa pel costat MUR al 14%** (`src/proposta/rampa.js`, sense canvis): ha
  d'arribar a 153 perquè el garatge és a PB.
- Terreny estampat amb `applyPrimerTerrain()` (`src/proposta/terreny.js`) i murs
  abancalats amb `computeWallRuns()` (`src/proposta/murs.js`) — **sense canvis**.
- Posició/rotació de la casa: **paral·lela al MUR**, `posX:-2, posZ:-4.75,
  casaRot:-18.2` (les del PRIMER_PRESET). Piscina com al Primer (`poolX:-4, poolZ:4`).

## 3. Programa i geometria de la casa (`src/proposta/tercer/casa3.js`)

Coordenades LOCALS com `casa1p.js` (x→est, z→sud), envolvent principal 18,6×8,2
centrada a (0,0).

### PB (cota 153) — forma en L, ~190,5 m² tancats
- **Es reutilitza la distribució del Primer dibuix** (mateixos rectangles de
  `ROOMS` de `casa1p.js`) amb DOS canvis:
  1. El **despatx desapareix de PB** (puja a P1 com a estudi). El seu rectangle
     (−0.37→3.20 × −4.10→−0.45) es reparteix en: **Escala** (−0.37→1.40, ~6,5 m²)
     i **Armaris/instal·lacions** (1.40→3.20, ~6,6 m²).
  2. **Garatge** (−9.3,−9.1)→(−3.3,−4.1) i **traster** (−3.3,−8.1)→(−1.3,−4.1)
     passen a `tipus:'int'` funcionalment: volum TANCAT integrat (murs perimetrals
     d'obra, coberta = terrassa de P1). El garatge té **porta seccional** a la
     façana oest (x=−9.3, on arriba la rampa) i porta de pas cap al rebedor.
- Contorn del volum tancat (per a dins/fora i ocupació): polígon en L =
  barra principal 18,6×8,2 ∪ ala NW (garatge+traster, amb l'esglaó del traster
  que és menys profund: z fins a −8.1 en lloc de −9.1).

### P1 — volum petit (~25 m²) + terrassa
- Franja nord sobre l'escala: x∈[−0.37, 6.0] × z∈[−4.10, −0.45] (6,37×3,65):
  **Arribada escala** (−0.37→1.40), **Estudi/hab. extra** (1.40→5.00, ~13,1 m²),
  **Bany 3** (5.00→6.37, ~5,0 m²). Alçada de planta = `S.altPlanta`.
- **Terrassa solàrium-gimnàs**: tota la resta de la coberta de PB (barra principal
  + ala del garatge), paviment clar, **barana de vidre** perimetral, 2 gandules i
  una zona marcada de gimnàs (estora fosca + 2 aparells esquemàtics).

### Voladís sud (el «porxo cobert» de la imatge)
- La llosa del terra de P1/terrassa **vola 2,5 m** més enllà de la façana sud en
  tota la llargada de la barra (18,6 m): banda z∈[4.10, 6.60], gruix ~0,25, amb
  barana de vidre al cantell. Cobreix la vidriera del menjador i part del porxo.
- El **porxo de PB es manté** (tarima 5×4 a x 3.5→8.5, z 4.1→8.1) però SENSE
  pilars ni coberta pròpia: el sostre és el voladís (els 1,5 m més enllà dels
  2,5 queden descoberts, tarima a cel obert — no computa).

### Façanes
- Estil del Primer dibuix (materials `casa1p.js`): parets clares, finestres per
  tipus de peça (taula `WIN`), vidrieres del menjador a S i E, porta d'entrada al
  nord. P1 amb finestra horitzontal a l'estudi (vistes SE) i finestra petita al bany.
- Etiquetes de m² reals per peça (sprite `label`), incloses les de P1 (més altes)
  i «Terrassa solàrium · N m²», commutables amb `S.showRooms`.

## 4. Normativa i HUD (honest)

`tercerFootprints()` retorna `{tancat: 190.5, cobert: 46.5, porxo: 0, garatge: 0}` —
el garatge i el traster JA són dins de `tancat`; `cobert` és la projecció del
voladís (18,6×2,5) i computa al **50%** (mateix criteri que el porxo).

| Concepte | Valor | Límit | HUD |
|---|---|---|---|
| Ocupació 190,5 + 46,5·50% | ~213,8 m² (26%) | 164,11 | ❌ vermell |
| Sostre PB 190,5 + P1 ~25 | ~215,5 m² | 246,17 | ✓ |
| Volum dins zona edificable | no (barra de 18,6 m) | — | ❌ «fora» |

El HUD mostra el desglossament `(190+23+0)` i marca vermell/fora sense maquillar res.

## 5. Integració (commutador de 4 versions)

- `src/versions.js`: `VALID` += `'tercer'`; `TERCER_PRESET` = clon del
  `PRIMER_PRESET` (mateixos cota/rampa/posició/piscina) amb `plantas:2`;
  `APPLY.tercer = applyPrimerTerrain`; `PRESETS.tercer = TERCER_PRESET`.
- `index.html`: 4t botó a `.verseg` — «Tercer dibuix».
- `src/main.js`: `rebuild()` amb 4a branca (clear de les altres cases +
  `buildTercerHouse`); `buildProposta` (rampa/murs/plataforma del Primer) passa a
  executar-se quan `currentVersion()` ∈ {`primer`,`tercer`}.
- `src/ui.js`: branca `tercer` a `updateNormativaHUD` (desglossat i «fora»
  honestos); els grups de panell amb `data-ver="primer"` que controlen rampa i
  cotes també visibles a `tercer` (data-ver amb llista d'espais, match per
  `includes`); el listener de sliders re-estampa terreny també a `tercer` (ja ho
  fa: crida `applyVersionTerrain()` quan `version !== 'solar'`).

## 6. Tests (`tests/tercer.test.js`, vitest, geometria pura)

1. Àrees del programa: `tancat ≈ 190,5 ±1`, P1 (estudi+bany) entre 17 i 20 m²,
   sostre total < 246,17 (✓) i ocupació > 164,11 (l'excés és **volgut** — el test
   documenta la decisió, no la «corregeix»).
2. Contorn en L amb rotació −18,2°: 6+ vèrtexs, aplicant `posX/posZ/casaRot`.
3. Voladís: banda 18,6×2,5 adjacent a la façana sud (z de 4,10 a 6,60).
4. L'escala de PB i l'arribada de P1 se solapen en planta (mateix forat).

## 7. Fora d'abast

- No es toca el terreny/rampa/murs del Primer (reutilització pura).
- No es modela l'interior de P1 més enllà d'envans i etiquetes.
- Retranqueigs per llindar i criteri d'ocupació segueixen PENDENTS d'arquitecte.
