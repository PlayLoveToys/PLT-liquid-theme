# Plan: cerrar EX-3 — retirar `plt-carousel-compat.css`

Fecha: 2026-12-20 · Base: `origin/dev-ai` @ `eb43495` · Rama propuesta: `agent/R32-retire-carousel-compat-css` (registrar **R32** en §5 de `docs/ds-agent-cycles-plan.md` antes de crear la rama) · PR base `dev-ai`, nunca `stage`/`main`.

## 1. Hallazgos verificados (2026-12-20)

- Criterio de cierre de EX-3 (`docs/ds-architecture.md:31`): `plt-carousel-compat.css` **sin consumidores**.
- La hoja se carga site-wide en `layout/theme.liquid:351` (unlayered, tras `theme.css`); `layout/password.liquid` no la carga.
- **Consumidores reales a nivel de selector: 2, no 5.** La nota del plan pendiente confunde consumidores de `ds-carousel` con consumidores de la hoja compat:
  - `blocks/b-carousel.liquid:24-25` — `nav_overlay: true`, `track_class: 'plt-carousel-track'`, slides `carousel-item` (usa reglas overlay-nav líneas 2–34 y grid escritorio líneas 83–96).
  - `sections/collection-list.liquid:32-33` — `nav_overlay: true`, `track_class: 'b-carousel'`, slides `b-carousel-item` (usa overlay-nav + reglas track líneas 36–82).
  - `sections/slideshow.liquid`, `snippets/ds-multicolumn.liquid`, `snippets/product-detail-complementary.liquid` renderizan `ds-carousel` pero **ningún selector suyo aparece en la hoja compat**; sus estilos base viven en el DS (`packages/design-system/src/patterns.css:1158-1218` → compilado en `assets/theme.css`).
- El DS **no tiene variante overlay-nav**: `patterns.css` solo define `.plt-carousel*` base + `.plt-carousel--grid-lg`. El parámetro `nav_overlay` de `snippets/ds-carousel.liquid:10` es una variante solo del tema.
- Desglose de la hoja (96 líneas): líneas 2–34 = nav superpuesta (variante de ds-carousel); líneas 36–96 = paridad legacy Bulma del track (`b-carousel`, `plt-carousel-track`/`carousel-item`).
- Cascada segura al mover: todos los selectores de la hoja tienen especificidad ≥ (0,2,0) frente a las bases (0,1,0) de `patterns.css`; no hay reglas competidoras. La hoja es unlayered y carga tras `theme.css`; mover las reglas unlayered a `styles/global.css` (compilado a `theme.css`) preserva el resultado computado.

## 2. Decisión: dónde viven los estilos

- **Ruta del tema (recomendada, ejecutable por agentes):** mover las 96 líneas a `styles/global.css` (unlayered, tras los `@import`, junto a los otros overrides theme-side como `.plt-product-detail__thumbs-wrap`), rebuild con `npm run build:css`, y luego retirar la hoja (ciclo R). Cierra EX-3 hoy.
- **Ruta DS (alternativa, fuera de alcance del agente):** U-cycle en `PLT-design-system` añadiendo `plt-carousel--overlay-nav` al contrato Carousel + pin P. Requiere merge humano en el repo DS (AGENTS.md: la automatización de merge no aplica ahí). Queda como **follow-up opcional para Alejandro**; no bloquea EX-3.

## 3. Pasos

1. **Pre-chequeo anti-R-n prematuro:** `git grep` en todo el tema de `plt-carousel-compat`, `plt-carousel--overlay-nav`, `b-carousel-item`, `plt-carousel-track`, `carousel-item`, `b-carousel` → documentar que solo quedan `blocks/bCarousel.liquid`→`blocks/b-carousel.liquid`, `sections/collection-list.liquid`, `snippets/ds-carousel.liquid` (params), `tools/`, `docs/`.
2. **Mover CSS:** copiar las 96 líneas de `assets/plt-carousel-compat.css` a `styles/global.css` (unlayered, con comentario de provenance); `npm run build:css` regenera `assets/theme.css`. Ciclo (CSS): `npm run check:theme-css` OK.
3. **Retirar la hoja:** borrar `assets/plt-carousel-compat.css`; quitar `layout/theme.liquid:351`; añadir `'plt-carousel-compat.css'` a `RETIRED_ASSET_FILENAMES` en `scripts/check-no-legacy.mjs`.
4. **Harness:** en `tools/snippet-harness/render.mjs` eliminar el inline de la hoja (línea ~212; `theme.css` ya se inyecta en la línea 229 y contendrá las reglas; conservar el `<script>` de `plt-carousel.js`). Ampliar los casos `b-carousel-desktop` y `collection-list-carousel` con `assertRetiredAsset` (`tools/snippet-harness/lib/assert-retired-asset.mjs`): la hoja no existe ni se referencia en `assets/`, `blocks/`, `config/`, `layout/`, `sections/`, `snippets/`, `templates/`.
5. **Docs:** registrar R32 en §5 de `docs/ds-agent-cycles-plan.md`; marcar EX-3 **cerrada** en `docs/ds-architecture.md:31`; actualizar la fila EX-3 del plan pendiente `.kilo/plans/1797693469449-ds-pendientes-investigacion.md` (rev. 9) y `docs/ds-migration-registry.json` si aplica. **No tocar** `docs/ds-file-inventory.json` (censo del baseline).
6. **Gates antes de push** (CONTRIBUTING.md): `check:plt`, `check:theme-css`, `check:theme-schemas`, `check:tailwind-arbitrary`, `check:no-legacy` (también con `LEGACY_ENFORCE_BULMA=1`), `test:templates:ci`, `check:theme-check` (≤ baseline 6/362), `test:harness` (todos los casos, en especial `b-carousel-desktop`, `collection-list-carousel`, `carousel`, `carousel-collection-card`, `slideshow-carousel`, `multicolumn-carousel`, `multicolumn-2x2`, `pdp-complementary`), `check:branch-flow -- --self-test`.
7. **Merge:** propio a `dev-ai` solo con CI verde sobre el SHA exacto de la cabeza (`--match-head-commit`), sin conflictos ni "changes requested"; si entra otro PR, rebase con merge-commit y esperar CI. No force-push; nunca `stage`/`main`.

## 4. Riesgos y notas

- **Cambio de cascada:** las reglas pasan de hoja aparte (tras `theme.css`) a dentro de `theme.css` unlayered. Selectores únicos y más específicos que las bases → estilos computados idénticos. El harness debe confirmar parity: b-carousel 85 %/slide en móvil y ~25 % en ≥1152 px; collection-list igual; nav oculta en ≥1152 px.
- `b-carousel` es **bloque** (puede aparecer en cualquier sección): por eso se mantiene carga site-wide vía `theme.css`; no intentar carga por sección.
- Si E3 exige dividir: PR 1 = mover CSS + rebuild (ciclo CSS); PR 2 = R32 (borrar hoja + load line + ratchet + `assertRetiredAsset`).
- Preview C01 sigue bloqueado (proxy); no se verifica en Preview.
- Seguimiento opcional (humano, repo DS): U para incorporar `plt-carousel--overlay-nav` al contrato Carousel del DS y retirar después las reglas de `styles/global.css` con el pin correspondiente.

## 5. Criterio de cierre de EX-3

`git grep plt-carousel-compat` = 0 en el árbol del tema (salvo `RETIRED_ASSET_FILENAMES` y docs); la hoja no existe en `assets/`; `check:no-legacy` OK; `test:harness` 100 %; `docs/ds-architecture.md` marca EX-3 cerrada.
