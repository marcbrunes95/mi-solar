# Primer dibuix — proposta casa 1 planta amb rampa (disseny)

**Data:** 2026-07-10 · **Aprovat per:** Marc (xat) · **Estat:** pendent de revisió final

## 1. Objectiu

Nova proposta de disseny sobre la parcel·la real (topogràfic T-2631), commutable des
de la web amb la versió actual:

- **«El meu solar»** — l'escena actual (casa L 2 plantes, explanada editable).
- **«Primer dibuix»** — casa d'1 planta a cota ~151, rampa de cotxe pel lateral
  «Oest», murs de contenció ≤ 2,5 m abancalats, piscina 20 m².

## 2. Decisions preses (Marc, 2026-07-10)

| Tema | Decisió |
|---|---|
| Ocupació | Tancat computa 100%, **porxo 50%**, **garatge obert 0%** (criteri de Marc, pendent de contrast amb l'arquitecte). El panell mostra el desglossament. |
| Normativa | Taula PGOU març 2025 (aportada per Marc, sobre 820,56 m²): **ocupació màx 164,11 m²**, **sostre màx 246,17 m²st (0,30)**, espai lliure 35% = 287,20 m². S'actualitza `NORM`. |
| Rampa | Dins el retranqueig de 5 m del costat «Oest» (permès segons Marc, pendent de confirmar per ordenança). Pendent objectiu **12%**. |
| Garatge obert (30 m²) | Al **fons de la casa** (zona alta); hi arriba la rampa. |
| Porxo (20 m²) | Terrassa coberta del menjador, costat carrer/vistes. |
| Piscina | Es manté, 20 m², vora SW/S de la casa a la plataforma 151. |

## 3. ⚠️ Aclariment crític de costats (trampa de noms)

Els noms «Nord/Oest» de les escriptures **no coincideixen amb la brúixola** de
l'escena. El que compta per a la implementació:

- Costat **«Oest» legal = costat del MUR (38,27 m)** = segment `C→A` del polígon
  (`TOPO_BOUNDARY`: C = últim punt, A = punt 0/àpex). El seu cantó de carrer (C) està a
  **cota 148,74** (punt topogràfic real al mateix cantó). **La rampa va aquí.**
- Costat «Nord» legal = costat de la TANCA (37,49 m) = segment `A→B`. El seu cantó de
  carrer (B) està a ~146,6. **NO és el costat de la rampa.**
- L'àpex A (fons) està a ~155. La UI ja etiqueta els costats amb els noms legals.

## 4. Rampa — càlcul (verificat amb el topogràfic)

- Inici: cantó C a **148,74**. Final: plataforma/garatge a **151,00**. Desnivell: **2,26 m**.
- Al **12%** (defecte, editable; màx normatiu orientatiu 18% CTE): assoleix 151 a
  **s = 18,8 m**; després continua plana fins al garatge al fons. Amplada 3,2 m (editable).
- Perfil natural vs rampa (IDW local a 1,7 m del límit): desmunt d'1,2–2,8 m al tram
  inclinat i **2,8–3,8 m** al tram pla del fons → **supera 2,5 m** al tram final.

## 5. Murs de contenció — regla

Alçada de mur en cada punt = cota natural − cota rampa/plataforma. On > 2,5 m →
**abancalament: 2 murs esglaonats** amb banqueta enjardinada ≥ 1,5 m entre ells
(p. ex. fons de plataforma: 2 murs d'~1,6–1,9 m). Els murs es dibuixen en 3D
(formigó) i el seu desmunt entra al balanç de terres.

## 6. Plataforma a cota 151 (zona groga)

Polígon digitalitzat aproximadament de l'esbós de la fitxa (centre-est de la parcel·la,
entre el retranqueig de carrer i prop del límit del fons); DEM aplanat a 151
programàticament (no a pinzell) amb `resetDEM` + aplicació de plataforma. El jardí SE
queda en pendent natural cap al carrer. `computeVolumes()` dona desmunt/terraplè reals.

## 7. Casa d'1 planta — programa (imatge de Marc, 145 m² útils interiors)

| Zona | Peces (m²) |
|---|---|
| Suite | habitació 16 · vestidor 8 · lavabo 6 |
| Habitacions | despatx 12 · extra 1 12 · extra 2 12 · lavabo 5 |
| Dia/serveis | cuina 15 · menjador-sala 35 · rebost 4 · safareig 6 · instal·lacions 4 · rebedor+pas 10 |
| Exterior | garatge obert 30 (fons) · traster ext. 8 · porxo 20 (menjador) |

Distribució de referència (esbós fitxa): zona dia oberta a vistes/carrer amb porxo;
zona nit cap al fons; serveis al mig; garatge obert + traster al fons tocant la rampa.
**Nota:** amb gruixos de mur la petjada real superarà els m² útils (~10–15%); el
panell d'ocupació ho mostrarà i s'ajustarà iterant.

Implementació *data-driven*: `plans.js` amb rectangles d'habitació (nom, m², posició);
render: solera a 151, envans, etiquetes per peça amb nom+m², coberta plana ocultable
per veure l'interior. Editable per iterar la distribució (roadmap #2).

## 8. Commutador de versions

Selector a la capçalera: **«El meu solar» / «Primer dibuix»**. Cada versió és un
*preset* complet (estat S + DEM + objectes propis: plataforma, rampa, murs, casa-pla).
Es desa l'elecció (localStorage). Export/Import JSON segueix funcionant per versió.
Desenvolupament en branca git `primer-dibuix`, merge quan es validi.

## 9. Millores de fidelitat incloses (afecten les dues versions)

- **DEM amb IDW local** (10 veïns) en lloc d'IDW global: l'actual suavitza en excés
  (p. ex. cantó C: 148,94 vs 148,74 real; a mitja pendent fins a ~0,8 m d'error).
- `NORM` actualitzada segons la taula PGOU 2025 (àrea 820,56).

## 10. Fora d'abast (aquesta iteració)

Interiorisme detallat (mobles/portes), renders de materials, garatge soterrani de
l'antiga proposta, càlcul estructural dels murs.

## 11. Verificació

`npm run build` net · captures de les dues versions (commutant) · perfil de la rampa
sobre el DEM final (pendent ≤ 12%) · cap mur > 2,5 m · balanç de terres publicat al
panell · indicadors d'ocupació amb el desglossament 100/50/0.
