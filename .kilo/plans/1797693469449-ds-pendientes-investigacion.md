# Plan: pendientes de migración al PLT Design System (rev. 16, 2026-12-21 — C63 #390, R33 #392, R34 #393, Fase 6 #394, token editor map #396 hechos; queda U13 + DS#20–24 + WP-10 cola base.css bloqueada en DS#24)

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
| C33a (sliders featured-collection/blog a ds-carousel) | ✅ merged | PR #383, merge `a79d479` |
| C33b (grid main-collection a plt-product-grid) | ✅ merged | PR #384, merge `6a3988b` |
| C33c (main-list-collections a plt-auto-grid) | ✅ merged | PR #385, merge `ae64c17` |
| C63 (main-article resto, page, video, _collection-seo-faqs a DS) | ✅ merged | PR #390 |
| R33 (huérfanos de búsqueda de C34 retirados) | ✅ merged | PR #392 |
| R34 (hojas huérfanas de C63 retiradas) | ✅ merged | PR #393 |
| Fase 6 (check:ds-authority, check:ds-coverage, test:visual-regression en CI) | ✅ merged | PR #394 |
| Token editor map (4 decisiones de Alejandro 2026-12-20 → settings plt_* + :root) | ✅ merged | PR #396 |
| WP-10 cola base.css | ⛓ registrado en §5 del cycles-plan, pendiente; ⛔ preflight bloqueado en DS#24 (upstream, merge humano) | ver §1 |
| Quick add `bulk` | ⛔ bloqueado upstream DS#22 | — |
| Preview C01 / V-n | ⛔ bloqueado infra (allowlist proxy `*.shopifypreview.com`, H1) | al desbloquear, WO-007 debe incluir el **cambio visible de C80kc**: texto del body al 100 % (antes 75 %) — nada lo ha visto en Preview |
| 4 decisiones de tokens | ✅ merged (2026-12-21) | PR #396, plan `.kilo/plans/1797803821265-token-editor-mapping.md`, mapeo final en `docs/fase1-settings-token-map.md` |
| U13 | ⛔ sigue bloqueado (no se decidió en la ronda 2026-12-20) | — |

## 1. Lote siguiente (ordenado)

| # | Ciclo | Rama | Alcance | Aceptación |
|---|---|---|---|---|
| 1 | WP-10 cola | R-n seriados | Retirar `base.css` de `@layer legacy` (inventario previo de reglas vivas: `.media`, `.ratio`, `.global-media-settings`, `.deferred-media*`, …; moverlas a `styles/global.css` unlayered como R32), preflight (necesita DS#24, bloqueado upstream), raíz al 100 % (cierra EX-4; toca `layout/theme.liquid` y los `DAWN_ROOT` del harness) | cero CSS Dawn activo; ⛔ preflight bloqueado en DS#24 |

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

U13 (Alejandro); C01/Preview (allowlist proxy + preview activo, H1); DS#20–24 upstream (merge humano H2/H3); promociones a stage/main y branch protection (Alejandro); `docs/ds-port-plan.md` histórico no se toca.
