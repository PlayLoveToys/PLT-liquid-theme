# Plan: pendientes de migración al PLT Design System (rev. 10, 2026-12-20 — EX-1 y EX-3 cerradas; C34, C74, C80kc merged en dev-ai)

**Contrato vigente:** `docs/ds-implementation-plan.md`, `docs/ds-agent-cycles-plan.md`, `docs/ds-migration-registry.json`, `docs/ds-architecture.md`. `docs/ds-port-plan.md` es histórico.
**Convención de IDs:** decena = WP (C3x=WP-05, C6x=WP-08, C7x=WP-09, R-n=WP-10). Registrar cada ID nuevo en §5 **antes** de crear la rama.

## 0. Estado tras los merges en dev-ai

| Ciclo | Estado | Evidencia |
|---|---|---|
| C80kc (EX-1 cerrada) | ✅ merged | PR #375, head `38fc260`, merge `eb43495`; seguimiento PR #372 (head `5f1b0a9`, merge `341033c`) |
| C74 (newsletter forms DS) | ✅ merged | PR #378, merge `57a06d1` |
| C34 (main-search form DS) | ✅ merged | PR #381, merge `93a5a9d` |
| R32 (`plt-carousel-compat.css` retirada, EX-3 cerrada) | ✅ merged | PR #376, merge `2d84f13` |
| R31 (`customer.css` retirada) | ✅ merged | PR #374, merge `2251df1` |
| C73 (`main-order` DS) | ✅ merged | PR #371, merge `0ca3484` |
| C80kb (retiro `color-*`/`gradient`) | ✅ merged | PR #369, merge `baa7c80` |
| Verificación post-merge de dev-ai@341033c | ✅ hecha 2026-12-20 | harness 105/105; `git grep 'color-{{'` = 0; check:no-legacy ok; schemas ok; templates 44/44 |
| C33a/b/c, C63, WP-10 cola, Fase 6 tooling | ⛓ registrados en §5 del cycles-plan, pendientes | ver §1 |
| Quick add `bulk` | ⛔ bloqueado upstream DS#22 | — |
| Preview C01 / V-n | ⛔ bloqueado infra (allowlist proxy `*.shopifypreview.com`, H1) | al desbloquear, WO-007 debe incluir el **cambio visible de C80kc**: texto del body al 100 % (antes 75 %) — nada lo ha visto en Preview |
| 4 decisiones de tokens + U13 | ⛔ decisión de Alejandro | `docs/fase1-settings-token-map.md:71-76` |

## 1. Lote siguiente (ordenado)

| # | Ciclo | Rama | Alcance | Aceptación |
|---|---|---|---|---|
| 1 | **C33a** (WP-05) | `agent/C33a-collection-blog-sliders` | Sliders de `featured-collection` y `featured-blog` sobre `ds-carousel` (cierra EX-3 para estos sliders); R-n retira `component-slider.css` cuando no queden consumidores | sin `slider-component` ni carga de `component-slider.css`; schema sin cambios |
| 2 | **C33b** (WP-05) | `agent/C33b-collection-grid-facets` | Grid de `main-collection` a `plt-product-grid` con facetas contra Product Grid; archivos: `sections/main-collection.liquid`, `snippets/facets.liquid` | sin clases `grid--*-col-*`; contratos de paginación y Section Rendering conservados |
| 3 | **C33c** (WP-05) | `agent/C33c-collection-variants` | Variantes de colección restantes (`templates/collection.*.json`, `sections/main-list-collections.liquid`) | mismas secciones migradas en todas las variantes |
| 4 | C63 (WP-08; dividir C63a/b… si supera E3) | `agent/C63-article-page-video` | Resto `main-article` (incl. `form__message`), `_collection-seo-faqs`, `sections/page.liquid` (`section-main-page.css`), `video.liquid`. **No** retirar `component-deferred-media.css` (también la cargan `main-product` y `featured-product`) | fichas |
| 5 | R-n huérfanos de C34 | `agent/R33-search-legacy` | Retirar `component-search.css`, `main-search.js`, `search-form.js`, `predictive-search.js`, `component-predictive-search.css`, `sections/predictive-search.liquid` (huérfanos tras C34) | `git grep` limpio de consumidores; gates verdes |
| 6 | WP-10 cola | R-n seriados | Retirar `base.css` de `@layer legacy`, preflight (necesita DS#24), raíz al 100 % (cierra EX-4) | cero CSS Dawn activo |
| 7 | Fase 6 | `agent/ops-visual-regression` | Crear `test:visual-regression` + `check:ds-authority` + `check:ds-coverage` y publicarlos en `.github/workflows/ci.yml` | jobs CI verdes |

**Regla anti-R-n prematuro (3ª vez que el nombre del archivo engaña):** antes de retirar cualquier hoja, ejecutar `git grep` del **nombre de la hoja** *y* de sus **selectores principales** en todo el tema; un archivo `*-compat.css` puede ser paridad viva de un componente DS (`plt-carousel-compat.css` rompe 5 superficies si se borra a ciegas).

## 2. Protocolo por ciclo (obligatorio)

1. Registrar el ID en §5 antes de la rama; rama `agent/<ID>-<slug>` desde `origin/dev-ai` (fetch primero); PR base `dev-ai`; nunca `stage`/`main`.
2. No editar artefactos sincronizados salvo ciclos P; no subir baselines para pasar gates.
3. Caso de harness nuevo/ampliado en `tools/snippet-harness/cases/`; ficha del registro + `GUARDED_FILES` si pasa a `migrated`; doc del WP en el mismo PR.
4. Si se toca `styles/global.css`: rebuild de `assets/theme.css` tras el rebase. Un solo escritor por WP; serializar pins/lockfile/bundle.
5. Gates antes de push: `check:plt`, `check:theme-css`, `check:theme-schemas`, `check:tailwind-arbitrary`, `check:no-legacy` (CI con `LEGACY_ENFORCE_BULMA=1`), `test:templates:ci` (44/44), `check:theme-check` (≤ 6/362), `test:harness`, `check:branch-flow -- --self-test`.
6. Merge propio solo con CI verde sobre el SHA exacto de la cabeza (`--match-head-commit` protege el merge), sin conflictos ni "changes requested". Si entra otro PR antes, actualizar la rama con merge-commit y esperar a CI verde (como se hizo con #371).
7. Al commitear, nombrar los archivos (nunca `git add -A`: el sandbox deja archivos de relleno sin seguimiento).

## 3. Fuera de alcance del agente

4 decisiones de tokens y U13 (Alejandro); C01/Preview (allowlist proxy + preview activo, H1); DS#20–24 upstream (merge humano H2/H3); promociones a stage/main y branch protection (Alejandro); `docs/ds-port-plan.md` histórico no se toca.
