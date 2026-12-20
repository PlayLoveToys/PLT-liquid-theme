# Plan: pendientes de migración al PLT Design System (rev. 9, 2026-12-20 — EX-3 cerrada por R32; ver plan `.kilo/plans/1797733445274-cerrar-ex-3-carousel-compat.md`)

**Contrato vigente:** `docs/ds-implementation-plan.md`, `docs/ds-agent-cycles-plan.md`, `docs/ds-migration-registry.json`, `docs/ds-architecture.md`. `docs/ds-port-plan.md` es histórico.
**Convención de IDs:** decena = WP (C3x=WP-05, C6x=WP-08, C7x=WP-09, R-n=WP-10). Registrar cada ID nuevo en §5 **antes** de crear la rama.

## 0. Estado tras los merges en dev-ai

| Ciclo | Estado | Evidencia |
|---|---|---|
| C80kb (retiro `color-*`/`gradient`, 24 archivos) | ✅ merged | PR #369, head `acad425`, merge `baa7c80` |
| C73 (`main-order` DS, sin `customer.css`) | ✅ merged | PR #371, head `7714499`, merge `0ca3484` |
| R31 (`customer.css` retirada) | ✅ merged | PR #374, head `4c33357`, merge `2251df1` con `--match-head-commit` |
| C80kc (EX-1 cerrada) | ✅ merged | PR #375, head `38fc260`, merge `eb43495` = **tip de dev-ai**; conflicto en `docs/ds-implementation-plan.md` resuelto con merge local de dev-ai (sin force-push), conservando la línea de C73 de dev-ai + la de C80kc |
| Verificación post-merge de dev-ai@eb43495 | ✅ hecha 2026-12-19 en local sobre el tip (rama local de verificación, sin commits propios) | `git grep 'color-{{'` = 0; no-legacy ok (con y sin `LEGACY_ENFORCE_BULMA=1`); schemas ok; templates 44/44; plt 34 artefactos; theme-css ok; tailwind-arbitrary ok; branch-flow self-test ok; inventory ok; harness **103/103**; theme-check 6/361 ≤ 6/362 |
| Ramas residuales | ✅ limpiadas por el humano | las tres ramas (`agent/C80kb-remove-shopify-gradients`, `agent/C80kb-retire-shopify-gradients`, `debug/c80kb-harness-annotations`) ya borradas en remoto | — |
| EX-3 (sliders / carrusel) | ✅ **cerrada (R32, 2026-12-20)** | `plt-carousel-compat.css` retirada: sus 96 líneas (nav superpuesta de `ds-carousel` + paridad `b-carousel`/`plt-carousel-track`) viven unlayered en `styles/global.css` → `theme.css`; consumidores a nivel de selector reales: solo `b-carousel` y `collection-list` (`slideshow`, `ds-multicolumn`, `product-detail-complementary` solo usan las bases del DS). Seguimiento opcional humano: U-cycle en el DS para `plt-carousel--overlay-nav` |
| C74, C34, C33, C63, WP-10 cola, Fase 6 tooling | ⛓ registrados en §5, pendientes | ver §2 |
| Quick add `bulk` | ⛔ bloqueado upstream DS#22 | — |
| Preview C01 / V-n | ⛔ bloqueado infra (allowlist proxy `*.shopifypreview.com`, H1) | al desbloquear, WO-007 debe incluir el **cambio visible de C80kc**: texto del body al 100 % (antes 75 %) — nada lo ha visto en Preview |
| 4 decisiones de tokens + U13 | ⛔ decisión de Alejandro | `docs/fase1-settings-token-map.md:71-76` |
| Galería PDP, quick view standard, header/navbar/megamenu/market-selector | ✅ hechos (C12c, C32, C22a-d, C80j) | fichas migrated, `preview_verified:false` hasta C01 |

## 1. Lote siguiente (ordenado)

| # | Ciclo | Rama | Alcance | Aceptación |
|---|---|---|---|---|
| 1 | **C74** (WP-09) — hecho 2026-12-20 (`agent/C74-newsletter-forms`) | `agent/C74-newsletter-forms` | Formularios newsletter restantes a controles DS (`aa-newsletter`, `aa-email-signup`, `email-signup-banner`, residual de `newsletter`, campos de `main-password-header`); R-n retira `component-newsletter.css`, `newsletter-section.css`, `section-email-signup-banner.css` (solo esas secciones las cargan). **Añadir:** residuos `field__input` huérfanos que ningún ciclo cubre — `snippets/gift-card-recipient-form.liquid` (4 usos) y `snippets/share-button.liquid` (1) | grep limpio; fichas; gates — harness 104/104 con caso nuevo `newsletter-forms` |
| 2 | C34 (WP-05) | `agent/C34-main-search-form` | Form de `main-search` sobre Search Field DS | grep limpio |
| 3 | **C33** (WP-05) | `agent/C33-collection-sliders-facets` | Sliders Dawn (`<slider-component>`) de `featured-collection` **y `featured-blog`** (únicos usuarios) a ds-carousel, facetas contra Product Grid, variantes de colección restantes; R-n retira **solo `component-slider.css`**. **No tocar `plt-carousel-compat.css`**: es la navegación superpuesta de ds-carousel, carga site-wide (`layout/theme.liquid:351`) y la consumen 5 superficies. Tras migrar los sliders, auditar `assets/global.js` (`SliderComponent`/`SlideshowComponent`) y `assets/theme-editor.js`: sin usuarios, limpiar el código muerto (WP-10) | `component-slider.css` retirada; EX-3 **sigue abierta** |
| 3b | **R32** (hecho 2026-12-20) | `agent/R32-retire-carousel-compat-css` | Hecho: las reglas de `plt-carousel-compat.css` se volcaron al tema (`styles/global.css`, unlayered) y la hoja se retiró; EX-3 cerrada. Pendiente opcional humano: U-cycle en el DS para incorporar `plt-carousel--overlay-nav` al contrato Carousel y retirar las reglas theme-side con el siguiente pin | EX-3 cerrada |
| 4 | C63 (WP-08; dividir C63a/b… si supera E3) | `agent/C63-article-page-video` | Resto `main-article` (incl. `form__message`), `_collection-seo-faqs`, `sections/page.liquid` (`section-main-page.css`), `video.liquid`. **No** retirar `component-deferred-media.css` (también la cargan `main-product` y `featured-product`) | fichas |
| 5 | WP-10 cola | R-n seriados | Retirar `base.css` de `@layer legacy`, preflight (necesita DS#24), raíz al 100 % (cierra EX-4) | cero CSS Dawn activo |
| 6 | Fase 6 | `agent/ops-visual-regression` | Crear `test:visual-regression` + `check:ds-authority` + `check:ds-coverage` y publicarlos en `.github/workflows/ci.yml` | jobs CI verdes |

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
