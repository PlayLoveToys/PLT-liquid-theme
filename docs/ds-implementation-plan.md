# Plan vigente de migración al PLT Design System

**Actualizado:** 2026-12-05 · **Rama de integración:** `dev-ai` · **HEAD revisado:** `dd00ac6` (PR #132) · **Pin DS efectivo:** `bf8e80a810242c85e8c5e2bded715a889aa50d80` (P6, 2026-12-08: `dev-ai` del DS con U6, sobre el pin de P1).
**Baseline original del plan:** 2026-12-03, `dce62246d21db3f41366a548a2e4f899858af4f2`, pin `bad8290`.

Este documento gobierna el trabajo restante. Sustituye las prioridades operativas del [plan histórico de port](ds-port-plan.md), que conserva el historial. La [arquitectura de presentación](ds-architecture.md) es el contrato normativo y el [registro de migración](ds-migration-registry.json) es la fuente del estado por componente.

## Objetivo y alcance

Migrar todos los componentes visuales activos de PLT-liquid-theme al PLT-design-system (DS), incluidos páginas, bloques, snippets y controles compartidos, sin alterar innecesariamente las funciones de Shopify. La misma biblioteca debe ser reutilizable en Hydrogen. El DS es la única fuente de verdad de color, tipografía, geometría, espaciado, elevación, estados y variantes. Liquid adapta datos, composición y eventos; Shopify aporta contenido, configuración funcional, mercados y operaciones comerciales.

No introducir un segundo sistema visual local. Si falta una capacidad reutilizable, implementarla y probarla en PLT-design-system, y después consumir su revisión aprobada en Liquid. Los ajustes de contenido del editor se conservan; los de presentación seleccionan variantes del DS, no redefinen tokens arbitrariamente. Preservar schema e IDs de secciones/bloques salvo migración explícita, compatible y documentada. Inventariar superficies de terceros y controles nativos Shopify; no declararlos conformes sin evidencia.

## Estado al 2026-12-05

Entre el 3 y el 5 de diciembre se integraron en `dev-ai` los PRs #70–#132. Resumen:

- **Dependencia DS:** el pin pasó por `5e710b6` (#74), `1eb678e` (#80, DS #28), `2994124`/`c8ac6c5` (#100/#101, DS #29/#30: grid de blog y flex-grow en media cards) y `920198b` (#110, DS #32: superficie degradada). `package.json` y lockfile coinciden.
- **Gates locales:** `test:templates:ci` 42/42 sin fallos permitidos (antes 40/42); Theme Check con baseline 6 errores / 362 warnings (`ci/theme-check-baseline.json`); 54 casos en `tools/snippet-harness/cases`.
- **Preview:** ningún componente tiene evidencia de Shopify Preview asociada a una revisión exacta. Hubo QA puntual sobre Preview de `dev-ai` (marco de cantidad PDP, #94), sin registro de estilos computados. Ningún componente está en `verified`.
- **Registro:** 33 fichas; `inventory_complete: false`. No se publica porcentaje de cobertura.

## Baseline y evidencias

- PR [#68](https://github.com/PlayLoveToys/PLT-liquid-theme/pull/68), merge `02946b8`: tema `playlovetoys.css`, multicolumn con d-card/d-btn/Tailwind y carga de Fredoka/Roboto Condensed.
- PR [#69](https://github.com/PlayLoveToys/PLT-liquid-theme/pull/69), merge `dce6224`: autoridad visual documentada, colores de marca/semánticos del DS, tipografía global, comprobación de compilación exacta y guardas progresivas.
- Excepciones vigentes (ver [arquitectura](ds-architecture.md)): superficies/texto de Shopify en secciones sin variante oscura DS (navbar y footer ya usan `plt-gradient-surface`); `plt-header-nav-compat.css` reducido pero aún cargado por `layout/theme.liquid`; `plt-carousel-compat.css`; SliderComponent de Dawn en multicolumn. Auditar también tokens merchant de botones y ancho de página. El schema multicolumn admite h2/h1/h0/hxl/hxxl, pero el render solo distingue dos tamaños.
- El inventario de WO-001 (450 archivos al baseline `de6a05f`) no se ha recalculado con la rama actual; varias hojas Dawn se han eliminado desde entonces (`section-footer.css`, `component-mega-menu.css`, `component-article-card.css`, reglas de `section-blog-post.css`).

## Paquetes y dependencias

Serie WP-01..11 (WP-01 corresponde al WP-DS-01 del PR #69). Los estados son de planificación, no de aceptación: «Parcial» significa que hay incrementos integrados sin evidencia Preview.

| WP | Prioridad | Estado | Dependencias | Entregable |
| --- | --- | --- | --- | --- |
| WP-01 Autoridad visual | P0 | Parcial | Ninguna | Contratos, inventario, excepciones y guardas |
| WP-02 Actualizar DS | P0 | Hecho técnicamente; Preview pendiente | Baseline WP-01 | Pin y artefactos sincronizados |
| WP-03 PDP | P1 | Parcial (3.1, 3.2, 3.3a–d) | WP-02 | PDP DS funcional |
| WP-04 Shell | P1 | Parcial (footer, megamenú, drawer, localización, breadcrumbs) | WP-02 | Header/nav/búsqueda/footer DS |
| WP-05 Colecciones/búsqueda | P1 | Parcial (cards, hero, filtros/orden/paginación) | WP-02; contratos WP-03/04 | Catálogo DS |
| WP-06 Homepage/secciones | P1 | Parcial (CTAs) | WP-02; carrusel/tipografía DS | Secciones reutilizables |
| WP-07 Carrito | P1 | Parcial (drawer y líneas con adaptadores DS) | WP-02; contratos WP-03 | Carrito DS |
| WP-08 Editorial | P2 | Parcial (article card migrada, grid/masonry de blog) | WP-02 | Blog, artículos, FAQ y páginas |
| WP-09 Formularios/cuentas | P2 | Parcial (formulario de comentarios) | WP-02; controles DS | Formularios y cuenta DS |
| WP-10 Retirar Dawn | P2 | En curso por consumidor | Consumidores migrados/verificados | Cero dependencias visuales Dawn activas |
| WP-11 Release | Gate | Pendiente | WP-01..10 cerrados | Evidencia integral y promoción autorizada |

WP-03..09 avanzan en paralelo por módulos. Serializar cambios del lockfile, bundle y CSS generado: varios merges del 5-dic tuvieron que reconstruir `assets/theme.css` por conflicto (#117, #119, #110, #128). Cualquier nueva capacidad upstream exige actualización del pin y pruebas de consumidores.

### WP-01 — Completar autoridad visual

- DS: auditar/implementar variantes clara y oscura, superficies semánticas de sección, mapeo de cinco tamaños de encabezado y carrusel responsive solo móvil si no están cubiertos por el contrato existente. La superficie degradada ya existe (DS #32).
- Liquid: eliminar overrides de superficies/texto, estilos de botones merchant y otros tokens visuales residuales después de validar reemplazos; retirar `plt-header-nav-compat.css` y SliderComponent al migrar sus consumidores.
- Completar el [registro](ds-migration-registry.json) con todas las secciones, bloques, snippets, templates, assets y dependencias transitivas; distinguir activo, opcional y sin referencias.
- `GUARDED_FILES` de `check:no-legacy` cubre hoy 11 archivos (footer, social-icons, multicolumn, main-article, buy-buttons, product-description, token-vars, theme.liquid, article-card, main-product, product-detail-price). Añadir cada archivo que pase a `migrated`.
- Aceptación: DS controla estilos computados en superficies claras/oscuras; no hay overrides no autorizados; cada excepción tiene plan de eliminación y ningún estado verificado carece de evidencia.

### WP-02 — Actualizar dependencia

- Hecho: pin inmutable en `package.json`/lockfile, adapters y bundle sincronizados, gates en CI; workflows temporales de adopción retirados (#74, #81). Evidencia en [ds-wp-02-candidate.md](ds-wp-02-candidate.md).
- Pendiente: comprobación en Preview asociada a la revisión del pin vigente.
- Regla para futuros bumps: seleccionar SHA de DS integrado, `npm ci`, `npm run sync:plt`, `npm run build:css`, `npm run check:plt` y gates completos; no editar artefactos sincronizados a mano.
- Adaptadores renderizados hoy por el tema: plt-article-card, plt-cart-drawer, plt-filter-bar, plt-market-selector, plt-megamenu, plt-pagination, plt-prose, plt-quantity-selector, plt-sort-select, plt-swatch. Sin consumidor todavía: plt-navbar (solo vendorizado), plt-predictive-search, plt-product-gallery, plt-buy-bar, plt-quick-view, plt-collection-card, plt-footer, plt-newsletter, plt-trust-bar.

### WP-03 — PDP y compra

Detalle en [ds-wp-03-pdp.md](ds-wp-03-pdp.md) y [ds-wp-03-dropdown-swatches.md](ds-wp-03-dropdown-swatches.md).

- Hecho: 3.1 descripción con plt-prose; 3.2 botones/alertas DS; 3.3a dropdown con d-select; 3.3b pills como radios d-btn; 3.3c swatches de radio con plt-swatch (DS #28); 3.3d swatches de dropdown (#82); marco Dawn del selector de cantidad eliminado (#94).
- Pendiente: 3.3e puente del Variant Picker con contrato DS (combined listings, muchas variantes); 3.4 galería (plt-product-gallery: adaptador, modelos 3D/XR, media por variante y conmutación hechos en C12a/C12b; layouts `stacked`/`columns` y móvil sin miniaturas siguen en la galería legacy hasta U3); 3.5 shell, disclosure, complementarios, featured-product (título y precio hechos en C13a con `product-detail-title`/`product-detail-price`; pestaña desplegable (`collapsible_tab`) hecha en C13b con `product-detail-disclosure` sobre la anatomía Faq del DS; corrige el precio rebajado oculto por `component-price.css`, que sigue afectando a la búsqueda predictiva (las tarjetas usan `product-card-price` desde C30); productos complementarios hechos en C13c con `product-detail-complementary` (disclosure Faq + ProductGrid) cuando caben en una página; las listas de varias páginas siguen con el slideshow Dawn hasta U4; `featured-product` con `product-detail-price` y enlace de detalles DS en C13d, con el `title` de cinco tamaños en clases Dawn hasta U1); 3.6 Preview en cuatro locales.
- Hecho (R11): `assets/component-show-more.css` retirada del tema. Sin consumidores (`inventory:ds`: `no-literal-reference`, 0 consumidores) y sin referencia dinámica (misma revisión que R10); el botón «mostrar más» de los precios por volumen de la PDP sigue con `component-volume-pricing.css` y `show-more.js`. La hoja entra en `RETIRED_ASSET_FILENAMES` de `check-no-legacy` y el caso `pdp-title-price` comprueba que no existe ni se referencia en el árbol del tema.
- Conservar IDs de variante, eventos, URL, precios dinámicos, agotados, cantidad, inventario, media, checkout dinámico, errores y carrito.
- Aceptación: producto simple/multivariante/agotado, variante por URL, cambio de media/precio/disponibilidad, añadir al carrito y compra rápida, teclado y responsive; captura de Preview real.

### WP-04 — Header, navegación y footer

- Hecho: footer reconstruido con d-footer/d-input/d-btn y `section-footer.css` retirado (#110); header y footer con `plt-gradient-surface` (#110); megamenú Shopify sobre plt-megamenu y `component-mega-menu.css` retirado (#116, flechas #132); submenús del drawer bajo d-menu (#131); selectores de país/idioma alineados, país solo con bandera y moneda (#105, #117, #121, #127); alineación de navbar (#112); breadcrumbs DS (#119); menú desplegable (`menu_type_desktop: dropdown`) sobre `details.d-dropdown` + `d-menu d-dropdown-content` con `plt-surface-reset` y submenús `d-menu` anidados, y adaptador `.header__menu-item.link--text` retirado de `styles/global.css` (C20).
- Hecho (R12): `assets/component-list-payment.css` retirada del tema. Sin consumidores (`inventory:ds`: `no-literal-reference`, 0 consumidores) y sin referencia dinámica (misma revisión que R11); el footer pinta los iconos de pago con utilidades desde #110. La hoja entra en `RETIRED_ASSET_FILENAMES` de `check-no-legacy` y el caso `footer-newsletter-input` comprueba que no existe ni se referencia en el árbol del tema.
- Hecho (C21, 2026-12-07): `header-search` sobre `plt-predictive-search` (resultados por Section Rendering con `sections/plt-predictive-search-results.liquid` y `assets/plt-predictive-search-bridge.js`); la hoja y el JS Dawn de predictive solo en la plantilla de búsqueda. Desbloqueado por el pin P1 (U5). Hecho (C22a, 2026-12-07): iconos de la barra con `plt-navbar__icon-action` y disparadores de los dos menús como botones DS de 16 px, sin clases Dawn de menú; `plt-header-nav-compat.css` solo conserva el drawer. Pendiente: C22b–d (selectores de mercado, drawer y armazón; C22c borra `plt-header-nav-compat.css` y C22d pasa el header a `migrated`).
- Aceptación: navegación completa en escritorio/móvil; búsqueda con/sin resultados, cambio de mercado, teclado y footer en superficie clara/oscura.

### WP-05 — Colecciones y búsqueda

- Hecho: cards de colección masonry con DS y overrides retirados de 404/lista (#126); contraste de enlaces de card (#108); precio rebajado tachado correcto (#118); hero de colección (espaciado, CTA compacto, disclosure a ancho completo: #111, #114, #115); precios del glosario (#95).
- Hecho (C30): card-product sobre el contrato Product Card: precio con el adaptador `product-card-price` (anatomía `plt-product-card__price`/`__compare-price`, sin clases Dawn `price*`; corrige el precio rebajado oculto por `component-price.css` y retira los overrides #37 de `template-collection.css`), valoración con `d-rating` de medias estrellas (sin `component-rating.css`) y `show_secondary_image` restaurado con `plt-product-card__hover-media`. La ficha sigue `partial`: compra rápida y popover de precios por volumen (C32), tipografía de título local y color del badge Free.
- Hecho (2026-12-07, decisión de Alejandro): tarjetas horizontales en móvil solo en las páginas de colección (`main-collection` y `main-collection-sanity`). Ajuste `row_cards_mobile` («Horizontal product cards on mobile», activado por defecto; las secciones guardadas sin el ajuste también lo activan): `card-product` recibe `row_mobile` y pinta la variante DS `plt-product-card--row` (foto a la izquierda y datos a la derecha por debajo de 40rem), y la celda de la rejilla Dawn ocupa todo el ancho por debajo de 40rem con `max-sm:w-full max-sm:max-w-full`. Desde 40rem la tarjeta vuelve a ser vertical en la rejilla de 2/4/5 columnas. Búsqueda, productos destacados y relacionados no cambian. Harness `collection-product-grid` ampliado.
- Hecho (C31a): resultados de `main-search` en un ProductGrid DS (`plt-product-grid`; el tope de columnas sigue `columns_mobile`/`columns_desktop` en el corte de 990 px de la rejilla Dawn y la rejilla DS baja de columnas si las tarjetas quedarían por debajo de su mínimo), con artículos y páginas como Editorial Card en la misma rejilla; la sección ya no carga `component-card.css` ni `component-price.css` (el envoltorio de `card-product` toma la altura de la celda con `h-full`). La ficha sigue `partial`: formulario de búsqueda (Search Field, junto a C21), facetas sobre Filter Bar, estados vacíos y la búsqueda predictiva Dawn de la plantilla (su precio usa la hoja Dawn que carga el header).
- Hecho (C31b): `featured-collection` sin slider (404, list-collections, placeholder del editor) en un ProductGrid DS (`plt-product-grid`, tope de columnas de `columns_mobile`/`columns_desktop` en el corte de 990 px; 2 en móvil para el placeholder); la sección ya no carga `component-card.css` ni `component-price.css` salvo con el quick add `bulk` (popover de volumen y precio del modal, C32). La ficha sigue `partial`: los sliders `swipe_on_mobile`/`enable_desktop_slider`, que usan la mayoría de las plantillas, siguen en SliderComponent de Dawn y `component-slider.css` hasta que el DS tenga un carrusel limitable a móvil (U1); tamaños de encabezado (U1).
- Hecho (C31c): `related-products` ya no carga `component-card.css` ni `component-price.css` (la sección no tiene quick add); el reset de la lista del ProductGrid (`plt-product-grid`) pasa a utilidades DS (`list-none m-0 p-0`) y el bloque de estilo solo fija los topes de columna (`columns_mobile` por debajo de 750 px, `columns_desktop` desde 750 px). El contrato de `product-recommendations` (`data-url`, `data-section-id`, `data-product-id`) no cambia. La ficha sigue `partial`: tamaños de encabezado (U1) y `section-related-products.css`.
- Hecho (C32): quick add `standard` de `card-product` sobre el DS. Con una variante y sin reglas de cantidad, añade al carrito desde la tarjeta con el contrato de `buy-buttons` (`product-form`, botón `d-btn d-btn-outline theme-label-bold`, error en `d-alert`); con varias variantes o reglas de cantidad, Quick View DS (`plt-quick-view`): el disparador es un enlace a la ficha (ruta sin JavaScript) y el diálogo nativo carga el `product-info` de la ficha mediante `assets/plt-quick-view-bridge.js`, con el preprocesado del quick add de Dawn (IDs `quickadd-`, sin cambio de URL, sin recogida en tienda, modal de media ni bloques `quick-add-hidden`; título enlazado a la ficha en lugar del `h1`). `product-form.js` cierra la vista rápida antes de abrir el cajón del carrito. Se conservan los IDs de formulario y botón, `aria-labelledby` con el título de la tarjeta y `data-product-url`. `featured-collection` y el bloque complementario de `main-product` ya no cargan `quick-add.js` ni `quick-add.css` con `standard`, y la tarjeta solo carga las hojas Dawn de precios por volumen con `bulk`. Sigue en Dawn el quick add `bulk` (modal de quick order list y popover de precios por volumen), sin contrato DS. Hallazgo: bajo la escala raíz de Dawn el cierre `d-btn-sm d-btn-circle` del modal DS mide ~18 px en móvil (el mismo que la lightbox de la galería y las facetas); lo resuelve la decisión de WP-01 pendiente desde C21.
- Hecho (R10): `assets/component-progress-bar.css` retirada del tema. Sin consumidores (`inventory:ds`: `no-literal-reference`, 0 consumidores) y sin referencia dinámica (`defer-stylesheet` solo carga `component-localization-form.css`; `avada-defer-css` no tiene llamadas); la barra de progreso del quick add `bulk` usa las mismas reglas de `base.css`. La hoja entra en `RETIRED_ASSET_FILENAMES` de `check-no-legacy` y el caso `product-card-quick-add` comprueba que no existe ni se referencia en el árbol del tema.
- Hecho (R17, 2026-12-08): `assets/quick-add.js` retirado del tema. Sin consumidores desde C32 (`inventory:ds`: `no-literal-reference`, 0 consumidores), sin referencia dinámica y sin ningún archivo que pinte `<quick-add-modal>`. El quick add `bulk` no cambia (`modal-dialog`, `bulk-modal`, `quick-add-bulk.js` y `quick-add.css`). El script entra en `RETIRED_ASSET_FILENAMES` de `check-no-legacy` y lo comprueba el caso `product-card-quick-add`.
- Pendiente: main-collection y variantes, sliders de featured-collection (U1), formulario y facetas de main-search, filtros contra Product Grid, quick add `bulk`.
- Conservar facetas, filtros aplicados, orden, paginación, URLs, consulta, disponibilidad, quick add y SEO.
- Aceptación: colección con/sin resultados, múltiples filtros, orden, paginación, búsqueda y quick view.

### WP-06 — Homepage y secciones reutilizables

- Hecho: CTAs de home con botones DS (#109).
- Hecho (C44a, 2026-12-07): multicolumn con los cinco tamaños de encabezado del DS (U1), texto en `plt-prose` y el swipe móvil sobre el Carousel DS con `plt-carousel--grid-lg` en lugar del SliderComponent de Dawn. Hecho (C44b, 2026-12-08): multicolumn-2x2 sobre las mismas piezas, con el cuerpo común en `snippets/ds-multicolumn.liquid`; `color_scheme` sigue sin efecto en esa sección (sin nuevo uso de EX-1) y `section-multicolumn.css` queda sin cargadores; retirada en R16 (2026-12-08). Hecho en el DS (U6, 2026-12-08): variantes del Hero para banners, PLT-design-system#47. Hecho (P6, 2026-12-08): pin de U6. Pendiente: auditar a-logo-motto y a-matrix. No duplicar secciones para Luxury Brands y Our Values.
- Hecho (C40, 2026-12-08; bloqueado desde el 2026-12-06 hasta U6 y P6): image-banner sobre el Hero DS con los ganchos de U6 y la escala de encabezados de U1; sin `section-image-banner.css` (queda `email-signup-banner` como consumidor), bloques `<style>` ni animaciones Dawn. `image_behavior` se retira del schema (sin variante en el DS; ningún consumidor lo usaba) y `color_scheme` queda sin efecto hasta C80a (caja sobre la superficie `base`).
- Decidido (C41 y C43, 2026-12-06): image-with-text y multirow se recortan al SplitCta DS actual (fondo `warning`, una acción primaria, media de 25 rem mínimo, tipografía fija). Los ajustes de presentación (alturas, ancho de la media, solape, posición y alineación, esquemas de sección y caja, estilos de texto, botón secundario, márgenes) se retiran del schema y no pasan a variantes del DS (U7 descartada). Ningún tema conectado al repo usa las secciones. C41 crea el adaptador `ds-split-cta` y C43 lo reutiliza por fila.
- Hecho (C41): image-with-text sobre el SplitCta DS mediante el nuevo adaptador `snippets/ds-split-cta.liquid` (anatomía del renderer: antetítulo `d-badge`, `h2.theme-headline-lg`, cuerpo `theme-body-lg`, una acción `d-btn-primary`; imagen con `image_tag`, `lazy` salvo `image_loading_eager`); schema recortado a `image`, `image_loading_eager`, `layout` (`image_first` → media a la izquierda) y un bloque de cada tipo (antetítulo, titular, texto y botón, con sus atributos del editor); el orden pintado lo fija la anatomía; rich text como texto plano; sin `component-image-with-text.css` ni `<style>` de márgenes. Ficha `migrated`, sección y adaptador en `GUARDED_FILES`. `multirow` sigue cargando `component-image-with-text.css` hasta C43. Preview pendiente (C01); cuerpo en móvil bajo la escala raíz de Dawn (EX-4).
- Hecho (C43): multirow con un SplitCta DS por fila mediante `snippets/ds-split-cta.liquid` (sin cambios; los atributos del editor de cada fila van en la raíz del SplitCta). `image_layout` elige el lado de la media por fila (`alternate-left`: filas impares a la izquierda; `alternate-right`: filas pares; `align-left`: todas; `align-right`: ninguna). Schema recortado a `image_layout` y, por fila, imagen, antetítulo, titular, texto, etiqueta y enlace del botón; el botón pasa a la acción primaria del SplitCta y sin enlace no se pinta; rich text como texto plano; imagen de la primera fila sin `lazy` (`fetchpriority` alto si la sección es la primera), el resto `lazy`. Sin `component-image-with-text.css` ni `<style>` de márgenes; la hoja queda sin consumidores (R-n). Ficha `migrated` y sección en `GUARDED_FILES`. Preview pendiente (C01); cuerpo en móvil bajo la escala raíz de Dawn (EX-4).
- Hecho (R2): `assets/component-image-with-text.css` retirada del tema. Sin consumidores desde C43 (`inventory:ds`: `no-literal-reference`, 0 consumidores) y sin referencia dinámica (`defer-stylesheet` solo carga `component-localization-form.css`; `avada-defer-css` no tiene llamadas). La hoja entra en `RETIRED_ASSET_FILENAMES` de `check-no-legacy` y los casos `image-with-text-split-cta` y `multirow-split-cta` comprueban que no existe ni se referencia en el árbol del tema. Estados de las fichas sin cambios (`migrated`).
- Hecho (C42): slideshow sobre el Carousel DS (`ds-carousel`, sin autoavance ni indicador de página) con un Hero DS por diapositiva mediante el nuevo adaptador `snippets/ds-hero.liquid` (anatomía del renderer, `h2`, imagen con `image_tag`); sin `slideshow-component`, `section-image-banner.css`, `component-slider.css`, `component-slideshow.css` ni bloques `<style>` por diapositiva; una diapositiva sola pinta el Hero sin controles. Hallazgos: sobre la media el titular y la acción outline conservan los colores de elemento del DS (`h1`–`h4`, `a`) y quedan oscuros (U9 propuesta); `theme-body-lg` mide ~9,6 px a 375 px bajo la escala raíz de Dawn (decisión de WP-01 pendiente desde C21). Preview pendiente (C01).
- Hecho (R4): `assets/component-slideshow.css` retirada del tema. Sin consumidores desde C42 (`inventory:ds`: `no-literal-reference`, 0 consumidores) y sin referencia dinámica (`defer-stylesheet` solo carga `component-localization-form.css`; `avada-defer-css` no tiene llamadas). La hoja entra en `RETIRED_ASSET_FILENAMES` de `check-no-legacy` y el caso `slideshow-carousel` comprueba que no existe ni se referencia en el árbol del tema. La ficha sigue `migrated`.
- Hecho (R13): `assets/component-modal-video.css` retirada del tema. Sin consumidores (`inventory:ds`: `no-literal-reference`, 0 consumidores) y sin referencia dinámica (misma revisión que R4); `sections/video.liquid` reproduce en línea con `video-section.css` y `component-deferred-media.css`. La hoja entra en `RETIRED_ASSET_FILENAMES` de `check-no-legacy` y el caso `pdp-gallery-media` comprueba que no existe ni se referencia en el árbol del tema.
- Decidido (C42, 2026-12-06): slideshow se recorta al Carousel DS con diapositivas Hero, sin autoavance ni indicador de página. Las anulaciones de fuente, tamaño en px, color, sombra y degradado por diapositiva se retiran del schema y no pasan a variantes del DS (U8 descartada). Ningún tema conectado al repo usa la sección. Las alturas, posiciones, caja de texto y velo solo volverán si U6 sale adelante por `image-banner`.
- Aceptación: 13 logos y enlaces, tres tarjetas de valores, media aspect-ratio, columnas 1..6, swipe móvil, modos de fondo, cinco tamaños de título y todos los templates que consumen multicolumn.

### WP-07 — Carrito y transacciones

- Estado: cart-drawer y cart-item-b ya renderizan plt-cart-drawer/plt-cart-line; falta inventario de dependencias Dawn y Cart Summary/Incentive Bar.
- Hecho (C50): página de carrito sobre el CartSummary DS (`snippets/ds-cart-summary.liquid`, checkout `button#checkout` de Shopify sobre `form#cart`, descuentos y nota de impuestos en la tarjeta) y la lista de líneas DS sin `page-width`, `h1` Dawn ni las reglas del carrito de `a-plt-custom-style.css`; `main-cart-items` y `main-cart-footer` en `migrated` y guardadas. Pendiente: línea sin imagen bajo `div:empty` de Dawn, alternativa sin JS de las líneas de la página, textos del descuento traducidos, Incentive Bar. Preview pendiente (C01).
- Hecho (R5): `assets/component-cart.css` retirada del tema. Sin consumidores (`inventory:ds`: `no-literal-reference`, 0 consumidores) y sin referencia dinámica (`defer-stylesheet` solo carga `component-localization-form.css`; `avada-defer-css` no tiene llamadas). La hoja entra en `RETIRED_ASSET_FILENAMES` de `check-no-legacy` y el caso `cart-page-shell` comprueba que no existe ni se referencia en el árbol del tema. Las fichas siguen `migrated`.
- Hecho (R6): `assets/component-cart-items.css` retirada del tema, junto con el `<link>` comentado de `layout/theme.liquid` que era su única mención. Misma revisión que R5 y mismas guardas (`RETIRED_ASSET_FILENAMES`, `cart-page-shell`). Las fichas siguen `migrated`.
- Hecho (R7): `assets/component-totals.css` retirada del tema. Sin consumidores; misma revisión que R5 y mismas guardas (`RETIRED_ASSET_FILENAMES`, `cart-page-shell`). Las fichas siguen `migrated`.
- Hecho (R8): `assets/component-discounts.css` retirada del tema. Sin consumidores; misma revisión que R5 y mismas guardas (`RETIRED_ASSET_FILENAMES`, `cart-page-shell`). Las fichas siguen `migrated`.
- Hecho (R18, 2026-12-08): `assets/cart.js` retirado del tema (script Dawn de la página de carrito: `cart-items`, `cart-remove-button`, `cart-note`). Sin consumidores (`inventory:ds`: `no-literal-reference`, 0 consumidores), sin referencia dinámica y sin ningún archivo que pinte sus elementos. El endpoint Ajax `/cart.js` de Shopify sigue en uso. Mismas guardas que R5 (`RETIRED_ASSET_FILENAMES`, `cart-page-shell`). Las fichas siguen `migrated`.
- Mantener Shopify como motor de carrito/checkout; verificar moneda, descuentos, cantidades, eliminar líneas, vacíos, errores, sincronización drawer/página, regalos y checkout.

### WP-08 — Editorial y contenido

- Hecho: article-card sobre plt-article-card / Editorial Card, `component-article-card.css` retirado (#98, #128); pin DS con fix de flex-grow (#101); grid/masonry opcional del blog con ajustes traducidos (#100).
- Hecho (C60b): rich-text con el bloque de texto en `plt-prose`, botones en `d-btn` (primario u outline) y posición y alineación con primitivas DS (`plt-container`, `plt-measure-long`) y utilidades Tailwind; sin `section-rich-text.css` ni animaciones Dawn; schema sin cambios; un botón sin enlace ya no se pinta. Ficha `partial` con guarda parcial: el encabezado (5 tamaños) espera U1, el antetítulo no tiene variante DS y el color scheme sigue EX-1. Sin preflight, `plt-prose` conserva los márgenes del navegador del primer y último párrafo (U10). Preview pendiente (C01).
- Hecho (C61): collapsible-content con las filas sobre la anatomía Faq del DS (`.plt-faq`, `d-collapse` en `<details>`, `theme-label-bold`, `plt-prose`), sin `component-accordion.css` ni la flecha Dawn; ids, `role="region"`, `aria-labelledby`, `h3`, primera fila abierta y schema sin cambios. Ficha `partial`: encabezado (5 tamaños, U1), caption, imagen y layouts en `collapsible-content.css`, esquemas EX-1. El contenido de página de una fila puede traer media ancha que `plt-prose` no contiene sin preflight (U10). Preview pendiente (C01).
- Hecho (C62): location/región con Section Header (anatomía `plt-section-header`, `h2 theme-headline-lg`), plt-prose (texto/descripción), `d-btn d-btn-primary` (CTA del mapa) y `plt-location-card` por location en `plt-auto-grid`; `location_map` sin clases `ai-map-*`, `<style>` inline ni `page-width` (iframe con `url_encode` y JSON-LD Service `areaServed` conservados); `service-area-link-list` con paginate 250 y estados vacíos conservados; schema de ambos bloques recortado a contenido. Ficha `location-map` migrada y guardada (el commit de C62 truncó el registro y no la añadió; repuesta en `agent/fix-C62-registry-truncation`). Hallazgo: los dos bloques sí se usan en 4 plantillas (`metaobject/location_page`, `local_page`, `region` y `page.our-locations`), cuyo JSON conserva valores de los ajustes de presentación retirados; ya no se pintan, y su limpieza no se ha verificado. Preview pendiente (C01).
- Hecho (R1): `assets/section-rich-text.css` retirada del tema. Sin consumidores desde C60b (`inventory:ds`: `no-literal-reference`, 0 consumidores) y sin referencia dinámica (`defer-stylesheet` solo carga `component-localization-form.css`; `avada-defer-css` no tiene llamadas). La hoja entra en `RETIRED_ASSET_FILENAMES` de `check-no-legacy` y el caso `rich-text-prose` comprueba que no existe ni se referencia en el árbol del tema. Fichas sin cambios (`rich-text` sigue `partial`).
- Pendiente: main-article (resto), páginas, FAQ de colección (`_collection-seo-faqs`), Section Header. Preview de article-card.
- Hecho (C60a, 2026-12-07): `main-page` (las 6 plantillas `page*`) con el título en el adaptador sincronizado `plt-section-header` (`h1`) y `page.content` en `plt-prose`, en `plt-container plt-container--narrow plt-section-stack`; sin `section-main-page.css` ni clases Dawn (`page-width`, `h0`, `rte`, animaciones); espaciado de las plantillas conservado. Desbloqueado por el pin P1 (U10 contiene media y tablas sin preflight). Ficha `main-page` `migrated` y en `GUARDED_FILES`; harness `main-page-prose`. `sections/page.liquid` sigue cargando `section-main-page.css`.
- Conservar contenido traducido, canonicals/hreflang (glosario corregido en #93), JSON-LD, paginación y enlaces.

### WP-09 — Formularios y cuentas

- Hecho: formulario de comentarios del blog con componentes DS (#107); input de newsletter del footer (#110).
- Hecho (C70): login (con recuperar contraseña), registro, reset y activación de cuenta sobre controles DS (SectionHeader, `d-label` + `d-input`, `d-btn`, `d-alert-soft`, `d-link`) en el contenedor estrecho del DS; sin `customer.css` ni las etiquetas flotantes de Dawn; schema, nombres, ids, `autocomplete`, cableado ARIA, `autofocus`, botón de Shop, invitado y destinos `#recover`/`#login` conservados. El texto del formulario usa `text-base`/`text-sm` (con los mínimos de EX-4) porque los roles `theme-label-*` del DS miden 7,5–8,75 px en móvil bajo la escala raíz de Dawn. Hallazgos: `d-input` necesita `box-border` sin preflight; alto de campo ~25 px a 375 px (EX-4); rojo de error como texto ~2,8:1; enlaces dentro de un aviso de error con el acento de la regla `a` (U2/U9). Preview pendiente (C01).
- Hecho (C71): página de cuenta y libreta de direcciones sobre primitivas DS (SectionHeader, `d-btn`, `d-table` con `border-collapse` dentro de `overflow-x-auto`, `d-label` + `d-input`/`d-select`, `d-card theme-bordered`, `d-link`) en los contenedores del DS; sin `customer.css`, iconos ni clases Dawn; schema, `customer.js` y sus ganchos, nombres, ids, `autocomplete`, `aria-expanded`/`aria-controls`, borrado con confirmación, selector de país/provincia, casilla de dirección por defecto, tabla de pedidos (ids, `headers`, roles, `data-label`) y paginación conservados. Los formularios se ocultan con `peer-not-aria-expanded:hidden` (la regla de `customer.css`, sin la utilidad `hidden`). Cambios visibles: la tabla de pedidos se desplaza dentro de su envoltorio en móvil (Dawn apilaba etiqueta/valor) y los campos van en una columna. Preview pendiente (C01).
- Hecho (C72): formulario de contacto sobre controles DS (`d-label` + `d-input`/`d-textarea`, `d-btn`, `d-alert-soft`, `d-link`) en el contenedor estrecho del DS; nombre y email en dos columnas desde 768 px; sin `section-contact-form.css` (sin consumidores, candidato a R-n), etiquetas flotantes, iconos ni clases Dawn; formulario `contact` (`ContactForm`), nombres, ids, `autocomplete`, patrón del teléfono, prellenado, cableado ARIA y schema conservados. Ficha `partial`: encabezado (5 tamaños, U1) y esquema de color (EX-1). Hallazgo: sin preflight, `d-textarea` y `d-input` no heredan la fuente del cuerpo (la nota del carrito y los comentarios ya lo sufren); queda para el DS. Preview pendiente (C01).
- Hecho (R3): `assets/section-contact-form.css` retirada del tema. Sin consumidores desde C72 (`inventory:ds`: `no-literal-reference`, 0 consumidores) y sin referencia dinámica (`defer-stylesheet` solo carga `component-localization-form.css`; `avada-defer-css` no tiene llamadas). La hoja entra en `RETIRED_ASSET_FILENAMES` de `check-no-legacy` y el caso `contact-form` comprueba que no existe ni se referencia en el árbol del tema. La ficha sigue `partial` (encabezado U1, EX-1).
- Pendiente: recalcular inventario (31 archivos era cifra histórica); pedido (`main-order`, último consumidor de `customer.css`; sin ciclo en el backlog).
- Mantener nombres de campos, accesibilidad, endpoints, validaciones nativas y comportamiento Shopify.

### WP-10 — Retirar Dawn progresivamente

- Retirado hasta ahora: `section-footer.css`, `component-mega-menu.css`, `component-article-card.css`, reglas del comentario en `section-blog-post.css`, `a-plt-custom-style.css` parcial, overrides de cards de colección en templates.
- Hecho (R9): `assets/component-pagination.css` retirada del tema. Sin consumidores (`inventory:ds`: `no-literal-reference`, 0 consumidores; `snippets/pagination.liquid` delega en `plt-pagination`) y sin referencia dinámica (`defer-stylesheet` solo carga `component-localization-form.css`; `avada-defer-css` no tiene llamadas). La hoja entra en `RETIRED_ASSET_FILENAMES` de `check-no-legacy` y el caso `pagination` comprueba que no existe ni se referencia en el árbol del tema.
- Hecho (R14): `assets/section-image-grid.css` retirada del tema. Sin consumidores (`inventory:ds`: `no-literal-reference`, 0 consumidores), sin referencia dinámica (misma revisión que R9) y sin uso de sus clases `image-grid*`. La hoja entra en `RETIRED_ASSET_FILENAMES` de `check-no-legacy` y el caso `dawn-flex-grids` comprueba que no existe ni se referencia en el árbol del tema.
- Hecho (R15): `assets/font-loading.css` retirada del tema. La hoja ya se marcaba como obsoleta («no longer loaded in theme.liquid»); sin consumidores (`inventory:ds`: `no-literal-reference`, 0 consumidores), sin referencia dinámica (misma revisión que R9) y ningún archivo añade la clase `fonts-loaded` de la que dependían sus reglas. La hoja entra en `RETIRED_ASSET_FILENAMES` de `check-no-legacy` y el caso `dawn-flex-grids` comprueba que no existe ni se referencia en el árbol del tema. Con R15 no queda ninguna hoja CSS sin consumidores: `collapsible-content.css`, `section-featured-product.css` y `video-section.css` siguen cargadas por sus secciones (disponibles en el editor aunque ninguna plantilla las use) y solo se retiran al migrar esas secciones.
- Construir grafo de referencias Liquid/CSS/JS (incluidos imports, assets diferidos y referencias dinámicas) antes de cada retirada. No borrar por nombre.
- Aceptación: cero CSS visual Dawn activo en superficie controlada; cero excepciones visuales; ningún asset eliminado conserva referencias activas.
- Último paso (decisión de WP-01, 2026-12-06): pasar la raíz de `layout/theme.liquid` al 100 % (sin `62.5%`) cuando no quede CSS Dawn en `rem`, y retirar los mínimos en px de U5. Cierra la excepción EX-4 de la [arquitectura](ds-architecture.md).

### WP-11 — QA integral y release

- Validar EN-CA, FR-CA, EN-US, ES-US; viewports 375, 768, 990, 1024 y 1440 px; teclado, foco, contraste, estados interactivos, editor y fuentes cargadas.
- Capturas y estilos computados en Shopify Preview con revisión del theme, locale, URL/template, viewport y fecha. No declarar PASS visual a partir de mocks.
- Validar comercio, SEO, accesibilidad y rendimiento contra baseline.
- Promoción dev-ai → stage → main con aprobación humana para stage y main según AGENTS.md.

## Registro y criterio de aceptación por componente

Estados: pending, partial, migrated, verified, blocked. `migrated` significa implementación completada y revisada estáticamente; `verified` requiere pruebas funcionales y evidencia visual real además de CI. Los bloqueados llevan motivo y dependencia.

Cada elemento debe tener ruta/ID, consumidores, contrato DS, dependencias heredadas, WP, estado, referencia de PR/commit y evidencia. Requisitos: componentes/primitivas/tokens oficiales; sin redefiniciones visuales locales ni CSS visual Dawn; comportamiento Shopify y contenido del editor conservados; render, responsive y estados probados; guardas CI; Preview verificado.

**Regla de proceso:** todo PR que migre un componente actualiza su ficha en el registro en el mismo PR. Entre el 4 y el 5 de diciembre varios PRs (#105–#127) no lo hicieron; esta actualización los recoge.

## Calidad y gates

Mantener check:plt, check:theme-css, check:theme-schemas, check:tailwind-arbitrary, check:no-legacy, test:templates, test:templates:ci, check:theme-check, test:harness y check:branch-flow. No flexibilizar baselines para hacer pasar un PR.

Pendientes de implementar (no existen todavía): check:ds-authority, check:ds-coverage y test:visual-regression. Un harness verde no sustituye la evidencia de Preview.

## Órdenes de trabajo

| Orden | Actividad | WP | Estado |
| --- | --- | --- | --- |
| WO-001 | Inventario y manifiesto | WP-01 | Parcial: grafo inicial (#71/#72); recalcular sobre HEAD actual |
| WO-002 | Validar candidato DS y actualizar pin | WP-02 | Hecho (#73/#74) |
| WO-003 | Sincronizar adapters y bundle | WP-02 | Hecho |
| WO-004 | Gates y regresión del bump | WP-02 | Hecho en CI; Preview pendiente |
| WO-005 | Cerrar excepciones visuales | WP-01 | Abierto |
| WO-006 | Migrar PDP | WP-03 | En curso (3.3e siguiente) |
| WO-007 | Preview mapeado a revisión: PDP, header/footer, article card | WP-03/04/08 | Siguiente (ciclo C01) |
| WO-008 | Recalcular inventario y completar fichas (header, breadcrumb, masonry, comentarios) | WP-01 | Siguiente (ciclo C00) |

Cada orden indica alcance, repositorio, rama, criterios, pruebas y evidencia. Eliminar activos heredados por consumidor, no de golpe. La ejecución se trocea en ciclos de agente según el [plan de ciclos autónomos](ds-agent-cycles-plan.md).

## Gobernanza y finalización

Partir del HEAD actualizado de dev-ai, usar una rama aislada por paquete o incremento coherente y abrir PR a dev-ai. Si hay cambios upstream, integrar el PR en DS antes de actualizar el pin consumidor. No modificar stage/main sin aprobación humana ni forzar ramas compartidas. Integrar cambios de docs/registro junto con cada PR.

Objetivo final: 100% de componentes visuales activos bajo control de PLT inventariados y verificados con DS; cero CSS visual Dawn activo y cero excepciones visuales no resueltas; 4/4 locales verificados; CI y QA aprobados. Las superficies de terceros se documentan, no se cuentan como migradas. Los porcentajes se calculan a partir del inventario completo. No se promete calendario.

## Documentos de seguimiento

- [Plan de ciclos autónomos de agente](ds-agent-cycles-plan.md)
- [WO-001 — inventario y grafo](ds-inventory-wo-001.md)
- [WP-02 — validación de candidato](ds-wp-02-candidate.md)
- [WP-03 — PDP](ds-wp-03-pdp.md) · [WP-03.3d — Dropdown Swatches](ds-wp-03-dropdown-swatches.md)
- [Colisiones de clases Dawn/Tailwind](dawn-tailwind-class-collisions.md)
- Históricos: [plan de port](ds-port-plan.md), [plan JS 2b](ds-port-2b-js-plan.md), [inventario Alpine](ds-port-alpine-inventory.md), informes `fase1-*`.
