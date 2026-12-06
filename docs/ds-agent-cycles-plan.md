# Plan de trabajo en ciclos autónomos de agente

**Fecha:** 2026-12-05 · **Base:** `dev-ai` en `dd00ac6`, pin DS `920198b` · **Ejecutor:** Claude Code (sesiones cloud / routines).

Este documento trocea el trabajo pendiente del [plan de implementación](ds-implementation-plan.md) en ciclos que un agente puede ejecutar de principio a fin sin intervención humana. No sustituye al plan: el plan define qué y por qué; este documento define en qué unidades se ejecuta. El prompt de la sesión que ejecuta cada ciclo está en [ds-agent-cycle-prompt.md](ds-agent-cycle-prompt.md).

## 1. Definición de ciclo y prueba de ejecutabilidad

Un ciclo es una sesión de agente que empieza en `origin/dev-ai` y termina con **un PR a `dev-ai` con CI verde**, o con un PR en draft con informe `blocked`. El agente nunca hace merge.

Un ciclo es **ejecutable** solo si su tarjeta cumple las 7 condiciones:

| # | Condición | Por qué |
| --- | --- | --- |
| E1 | Un solo repositorio | Un cambio DS + tema requiere un merge humano intermedio |
| E2 | Entradas completas en la tarjeta: archivos, adaptador DS, caso de harness y criterio de aceptación | Sin decisiones humanas a mitad de ciclo |
| E3 | Alcance ≤ 1 familia de componentes, ~≤ 8 archivos Liquid, ~≤ 600 líneas de Liquid a reescribir | Cabe en contexto con lectura completa de los archivos |
| E4 | Toda la verificación corre en la sesión: gates locales + caso de harness | El preview de `dev-ai` solo refleja el código tras el merge |
| E5 | No depende de un PR sin integrar | Las dependencias entre ciclos son gates de merge |
| E6 | No edita artefactos sincronizados (`snippets/plt-*.liquid`, bundle DS), salvo los ciclos de pin | Lo imponen `sync:plt` y `check:plt` |
| E7 | Salida definida: PR + ficha del registro + doc del WP actualizados | Regla de proceso del plan |

Una tarea que falla E1, E3 o E4 se divide o se encadena. Una que falla E2 necesita antes un ciclo de auditoría.

## 2. Tipos de ciclo

| Tipo | Repositorio | Resultado |
| --- | --- | --- |
| **I** — Implementación | Tema | Componente migrado a adaptador/primitivas DS |
| **U** — Upstream | PLT-design-system | PR al DS con la capacidad que falta. Siguiente paso: merge humano |
| **P** — Pin | Tema | Pin al merge DS, `sync:plt`, `build:css`, gates. Exclusivo: nadie más toca lockfile ni `theme.css` |
| **V** — Verificación | Tema (solo docs) | Evidencia de Preview sobre el tema `dev-ai`; fichas a `verified` |
| **A** — Auditoría | Tema | Inventario, scripts y docs; sin cambios de storefront |
| **R** — Retirada | Tema | Borra un asset Dawn cuyo grafo muestra cero consumidores |

## 3. Protocolo común

1. `git fetch origin dev-ai` y crear la rama `agent/<id>-<slug>` desde `origin/dev-ai`.
2. Leer la tarjeta, la ficha del [registro](ds-migration-registry.json) y el contrato del adaptador en `node_modules/@playlovetoys/platform/packages/design-system/contracts/components.md`.
3. Implementar reutilizando `snippets/plt-*.liquid`. Sin CSS visual local nuevo.
4. Añadir o extender un caso en `tools/snippet-harness/cases/` (patrones: `article-card.mjs`, `pdp-variant-swatches.mjs`; helpers en `tools/snippet-harness/lib/`).
5. Actualizar la ficha del registro y el doc del WP. Si el componente pasa a `migrated`, añadirlo a `GUARDED_FILES` en `scripts/check-no-legacy.mjs`.
6. Rebase sobre `origin/dev-ai`. Si el ciclo tocó `styles/global.css`, ejecutar `npm run build:css`.
7. Gates locales: `check:plt`, `check:theme-css`, `check:theme-schemas`, `check:tailwind-arbitrary`, `check:no-legacy`, `test:templates:ci`, `check:theme-check`, `test:harness`.
8. Push, PR a `dev-ai` y `gh pr checks --watch`. Hasta 2 intentos de corrección; si CI sigue rojo, dejar el PR en draft con informe `blocked`.
9. **Parada inmediata**, sin buscar rodeos, si: hace falta un cambio en el DS (abrir tarjeta U), hace falta una decisión de negocio, o un gate solo pasaría subiendo su baseline.

## 4. Prerrequisitos humanos (una sola vez)

- **H1** — URL de preview estable del tema `PLT-liquid-theme/dev-ai`. Las URLs de `tools/verify48-preview.mjs` son de un tema antiguo.
- **H2** — Acceso del entorno cloud a `PlayLoveToys/PLT-design-system` (`npm ci` instala `github:PlayLoveToys/PLT-design-system#920198b…`) y a la descarga de Chromium de Playwright.
- **H3** — Merge humano de los PRs a `dev-ai` (el executor de AGOS Core no está verificado) y de los PRs al DS.

## 5. Backlog de ciclos validado

Leyenda: ✓ ejecutable · ✂ dividido para cumplir E3 · ⛓ espera un gate (merge o prerrequisito).

### Ola 0 — Habilitación

| ID | Tipo | Alcance | Prueba | Veredicto |
| --- | --- | --- | --- | --- |
| C00 | A | `inventory:ds` sobre HEAD; actualizar [WO-001](ds-inventory-wo-001.md); completar consumidores en las fichas; medir la duración de los gates | Gates + JSON válido | ✓ |
| C01 | V | `tools/verify-preview.mjs` parametrizado (`PREVIEW_URL`, rutas, locales, viewports 375/768/990/1024/1440) a partir de `tools/verify48-preview.mjs`. Identifica la revisión comparando el hash de `assets/theme.css` servido con el de HEAD; capturas y estilos computados | Ejecución contra el preview; aborta si el hash no coincide | ⛔ blocked (2026-12-05). **Motivo:** el proxy de salida de las sesiones cloud rechaza `*.shopifypreview.com` (`curl`: `CONNECT tunnel failed, response 403`; Playwright: `net::ERR_TUNNEL_CONNECTION_FAILED`), así que el script no puede ejecutarse contra `PREVIEW_URL` dentro de la sesión (falla E4). **Falta:** permitir en la allowlist de red del entorno cloud el host del preview (`yjqfh422ij2ccm7t-60381986891.shopifypreview.com`, o `*.shopifypreview.com`) y la tienda que sirve sus assets (`cdn.shopify.com`). **Hipótesis:** H1 está cubierto (hay URL), pero H2 solo abrió GitHub y los registros de paquetes. **Siguiente paso:** ampliar la allowlist y quitar esta marca; el ciclo es ejecutable tal cual. V-n depende de este ciclo |

### Ola 1 — Tema, sin cambios DS (paralelizable entre WPs)

| ID | WP | Alcance | Harness | Veredicto |
| --- | --- | --- | --- | --- |
| C10 | 03.3e | Puente `product-variant-picker` ↔ `plt-variant-picker` (`plt:variant-change` ↔ VariantSelects) para los modos ya migrados | `pdp-variant-*` | ✓ |
| C11 | 03.3e | Combined listings y productos con muchas variantes | nuevo `pdp-variant-combined` | ⛓ C10 |
| C12a | 03.4 | Galería: imágenes y vídeo con `plt-product-gallery` | `pdp-gallery-mobile-overflow` + nuevo | ✂ ✓ |
| C12b | 03.4 | Modelos 3D/XR y cambio de media por variante en el adaptador `product-gallery` de C12a; conmutar `main-product`/`featured-product` y decidir layouts `stacked`/`columns` (legacy o tarjeta U). **Decisión:** legacy para `stacked`/`columns` y miniaturas móviles `hide`/`columns`; propuesta U3 | `pdp-gallery-media`, nuevo `pdp-gallery-variant-media` | ✂ ⛓ C12a |
| C13a–d | 03.5 | `main-product` (2319 líneas) por bloques: título/precio, disclosure, complementarios, `featured-product`. C13d migró el precio y el enlace de detalles de `featured-product`; su bloque `title` (5 tamaños de `heading_size`) espera U1 | `main-product-pdp-shell`, `featured-product-price` | ✂ ✓ cada uno |
| C20 | 04 | `header-dropdown-menu` a d-menu; retirar `.header__menu-item.link--text` de `styles/global.css`. Hecho: `details.d-dropdown` + `d-menu d-menu-xl d-dropdown-content plt-surface-reset`; el `a` activo de `d-menu` dentro de `plt-surface-reset` queda neutro sobre neutro por la regla del DS, el tema pone la etiqueta en un `span` `text-neutral-content` | `header`, nuevo `header-dropdown-menu` | ✓ (CSS) |
| C21 | 04 | `header-search` + `predictive-search` → `plt-predictive-search` | nuevo `predictive-search` | ⛔ blocked (2026-12-06). **Motivo:** la implementación funciona (harness `predictive-search` verde en lo funcional a 375 y 1440 px: modal, foco, petición Section Rendering, grupos, teclado, selección, envío con `options[prefix]=last`, caché, vacío, Escape), pero bajo la escala raíz de Dawn (`html` al 62,5 % × escala: 8,8 px en móvil, 12,1 px en escritorio) el PredictiveSearch del DS, todo en `rem`, pinta el campo y los títulos de opción a 7,7 px en móvil y 10,6 px en escritorio (el campo Dawn actual: 14 px; títulos `h5`: ~11,6–14,5 px), las miniaturas a 22 px y los enlaces de opción con el subrayado del navegador (el DS asume preflight; el tema no usa `scoped-preflight` ni `.plt-ds-root`). Corregirlo en el tema sería CSS visual local. **Falta:** decisión de WP-01 entre (a) U5 en el DS o (b) adoptar en el tema `scoped-preflight` + `.plt-ds-root` y retirar la escala raíz de Dawn (afecta a todos los componentes DS). **Hipótesis:** (a) es acotada y desbloquea C21 con P5; (b) es la solución de fondo, pero es transversal. **Siguiente paso:** decidir; con (a), U5 → P5 y reanudar C21 con `git apply docs/agent-patches/C21-header-predictive-search.patch` (header-search sobre el adaptador, `sections/plt-predictive-search-results.liquid` con el contrato en JSON, `assets/plt-predictive-search-bridge.js`, hojas y JS Dawn de predictive solo en la plantilla de búsqueda, foco de `details-modal.js` sin el input deshabilitado de la alternativa sin JS); su caso de harness ya exige la legibilidad (campo ≥ 14 px, títulos ≥ 12 px, sin subrayado) |
| C22 | 04 | Retirar `plt-header-nav-compat.css`; header a `migrated` + `GUARDED_FILES` | `header` | ⛓ C20, C21 |
| C30 | 05 | `card-product` al contrato Product Card. Hecho: precio con el adaptador `product-card-price` (sin clases Dawn `price*`; el precio rebajado ya no lo oculta `component-price.css`), valoración con `d-rating` y medias estrellas, imagen secundaria con `plt-product-card__hover-media`; overrides #37 de `template-collection.css` retirados. Compra rápida y popover de volumen quedan para C32 | `product-card*`, `price` | ✓ |
| C31a | 05 | `main-search`. Hecho: resultados en `plt-product-grid` (tope de columnas de `columns_mobile`/`columns_desktop` en el corte de 990 px de la rejilla Dawn) con productos, artículos y páginas; sin `component-card.css`/`component-price.css` (el envoltorio de `card-product` lleva `h-full`); guarda parcial en `check-no-legacy`. Formulario, facetas, estados vacíos y la búsqueda predictiva Dawn de la plantilla siguen pendientes | nuevo `main-search-results` | ✓ |
| C31b | 05 | `featured-collection`. Hecho: sin slider (404, list-collections, placeholder del editor), productos en `plt-product-grid` (tope de columnas de `columns_mobile`/`columns_desktop` en el corte de 990 px; 2 en móvil para el placeholder); `component-card.css`/`component-price.css` solo con el quick add `bulk` (C32); guarda parcial en `check-no-legacy`. Los sliders (`swipe_on_mobile`, `enable_desktop_slider`, la mayoría de las plantillas) siguen en SliderComponent de Dawn hasta U1 | nuevo `featured-collection-product-grid`, `featured-collection-*` | ✓ |
| C31c | 05 | `related-products`. Hecho: sin `component-card.css`/`component-price.css` (la sección no tiene quick add); reset de la lista de `plt-product-grid` con utilidades DS (`list-none m-0 p-0`), el bloque de estilo solo fija los topes de columna (corte de 750 px); contrato de `product-recommendations` sin cambios; guarda parcial en `check-no-legacy`. Encabezado (`heading_size`, U1) y `section-related-products.css` siguen | nuevo `related-products-product-grid` | ✓ |
| C32 | 05 | Quick view → `plt-quick-view`. Hecho: quick add `standard` de `card-product` con el botón DS (una variante) o el Quick View DS (varias variantes o reglas de cantidad; enlace a la ficha sin JS); `assets/plt-quick-view-bridge.js` carga el `product-info` de la ficha con el preprocesado Dawn y `product-form.js` cierra la vista rápida antes del cajón; sin `quick-add.js`/`quick-add.css` con `standard`. El quick add `bulk` (quick order list) sigue en Dawn sin contrato DS. Hallazgo: el cierre del modal DS mide ~18 px en móvil bajo la escala raíz de Dawn (decisión de WP-01 de C21) | `product-card-quick-add` | ✓ |
| C40 | 06 | `image-banner` → Hero | nuevo | ⛔ blocked (2026-12-06). **Motivo:** el contrato Hero del DS (`heading` obligatorio; `eyebrow`, `body`, una imagen, dos acciones) y su anatomía (`d-hero plt-hero`: media absoluta a todo el bloque, velo fijo `plt-hero__overlay`, texto blanco sobre el degradado, copia alineada al inicio, alto según el contenido, `theme-headline-lg`/`theme-body-lg` fijos, texto escapado) no cubren los ajustes de presentación de la sección: `image_2` (dos medias, apiladas en móvil con `stack_images_on_mobile`), `image_height` `adapt`/`small`/`medium`/`large`, `image_overlay_opacity` 0–100, `image_behavior` (ambient/fixed/zoom-in), `desktop_content_position` (9 posiciones), `desktop_content_alignment`/`mobile_content_alignment`, `show_text_box` + `color_scheme` (caja con esquema), `show_text_below` (texto bajo la imagen en móvil), `heading_size` (5 tamaños, U1), `text_style` (3 estilos) y `heading`/`text` en `inline_richtext`. Ninguna configuración de los consumidores cabe en el Hero: `blog.custom-blog` usa `adapt`, caja, texto bajo la imagen en móvil y centrado; `metaobject/html_pages` es un banner solo de imagen (un logo, sin bloque `heading`, que el contrato exige) con `adapt`. Mapear esos ajustes en el tema sería CSS visual local o una decisión de diseño. **Falta:** las variantes en el DS (U6) o la decisión de recortar el schema al Hero. **Hipótesis:** U6 acotada (alto según la proporción de la media, posición y alineación del contenido, caja sobre superficie, intensidad del velo, media apilada en móvil, variante solo media) desbloquea C40 con P6; recortar el schema obliga a rehacer el banner de `html_pages`. `slideshow` (C42) y `email-signup-banner` comparten `section-image-banner.css` y probablemente el mismo hueco. **Siguiente paso:** decidir entre U6 y recortar el schema; con U6, U6 → P6 → C40 |
| C41 | 06 | `image-with-text` → Split CTA | nuevo | ⛔ blocked (2026-12-06). **Motivo:** el contrato SplitCta del DS (`heading` obligatorio; `eyebrow`, `body`, una imagen, una acción, `media_left`) y su anatomía (`plt-split-cta`: rejilla 1fr 1fr desde 48 rem, fondo fijo `--plt-color-warning`, media con `min-height: 25rem` y `object-fit` del tema, `d-badge` como antetítulo, `theme-headline-lg`/`theme-body-lg` fijos, una sola acción `d-btn-primary`, texto escapado) no cubren los ajustes de presentación de la sección: `height` `adapt`/`small`/`medium`/`large`, `desktop_image_width` (3 anchos), `content_layout` `overlap`, `desktop_content_position` (arriba/centro/abajo), `desktop_content_alignment`/`mobile_content_alignment`, `section_color_scheme` + `color_scheme` (sección y caja con esquema; el SplitCta pinta siempre `warning`), `image_behavior` (ambient/zoom-in), `heading_size` (5 tamaños, U1), el bloque `caption` (2 estilos × 3 tamaños), el bloque `text` en `richtext` con 2 estilos y el bloque `button` repetible con estilo secundario. Además el contrato es de campos fijos y la sección compone bloques ordenables por el editor. Mapear esos ajustes en el tema sería CSS visual local o una decisión de diseño. No hay consumidores en `templates/` (solo se añade desde el editor), así que recortar el schema no rompe contenido guardado en el repo, pero sí cambia el color y el layout de cualquier instancia creada en el editor. **Falta:** las variantes en el DS (U7) o la decisión de recortar el schema al SplitCta. **Hipótesis:** U7 acotada (superficie de la sección y de la caja de contenido, alto según la proporción de la media y alturas, ancho de la media, posición vertical y alineación del contenido, solape, acción secundaria y composición por slots) desbloquea C41 con P7; `multirow` (C43) reutiliza `component-image-with-text.css` y la misma anatomía por fila, probablemente con el mismo hueco. **Siguiente paso:** decidir entre U7 y recortar el schema; con U7, U7 → P7 → C41 |
| C42 | 06 | **Hecho (C42):** `slideshow` sobre `ds-carousel` (sin intervalo, flechas con icono y etiquetas `previous_slideshow`/`next_slideshow`) y el nuevo adaptador `snippets/ds-hero.liquid` (anatomía del renderer, `h2`, `image_tag`); una sola diapositiva pinta el Hero sin controles; una acción sin enlace no se pinta (como el renderer); schema recortado según la tarjeta; ficha `migrated`, sección y adaptador en `GUARDED_FILES`. Hallazgos: sobre la media el titular conserva el color de encabezado del DS y la acción outline el de `a` (U9); `theme-body-lg` mide ~9,6 px a 375 px bajo la escala raíz de Dawn (decisión de WP-01). Tarjeta original: `slideshow` → Carousel DS con diapositivas Hero, **alcance recortado** (decisión de WP-06, 2026-12-06: sin U8; las anulaciones de estilo por diapositiva se retiran del schema, no pasan a variantes del DS). Ningún tema conectado al repo (`PLT-liquid-theme/main`, `dev-ai`, `stage`) usa la sección en sus plantillas (comprobado por la Admin API el 2026-12-06), así que el recorte no rompe contenido guardado. **Tarjeta:** archivos `sections/slideshow.liquid`, nuevo adaptador `snippets/ds-hero.liquid` (misma anatomía que `renderers/liquid/hero.liquid` del DS: `d-hero plt-hero`, `plt-hero--media`, `plt-hero__media`/`__overlay`/`__content`/`__copy`/`__actions`; con nivel de encabezado parametrizable para usar `h2` en las diapositivas, imagen con `image_tag` (anchos responsive; la primera con `fetchpriority` alto si la sección es la primera, el resto `lazy`) y `alt` de `image.alt`), `snippets/ds-carousel.liquid` sin cambios (`interval_ms: 0`, etiquetas `sections.slideshow.previous_slideshow`/`next_slideshow`) y, si hiciera falta, las claves huérfanas de `locales/*.schema.json`. Diapositivas a todo el ancho con utilidades Tailwind estándar de base completa y sin encogimiento (sin valores arbitrarios ni CSS local). **Schema que queda:** sección `accessibility_info` (aria-label de la región); bloque `slide` con `image`, `heading` → `heading` del Hero, `subheading` → `body`, `button_label` + `link` → acción primaria, o secundaria (outline) con `button_style_secondary`; `heading`/`subheading` siguen siendo `inline_richtext` y se pintan con `strip_html` + `escape` (el Hero escapa el texto). **Se retiran:** `layout`, `slide_height`, `slider_visual`, `auto_rotate`, `hide_controls`, `change_slides_speed`, `image_behavior`, `show_text_below`, `bottom_margin`; por diapositiva `cloudinary_id`/`cloudinary_public_id`/`cloudinary_alt` (no se pintan), `image_overlay_opacity`, degradado (4), `heading_font`/`subheading_font`, tamaños en px (4), colores de título, subtítulo y botón (4), sombras (10), `heading_size`, `show_text_box`, `box_align`, `text_alignment`/`text_alignment_mobile`, `color_scheme`; y las hojas `section-image-banner.css`, `component-slider.css`, `component-slideshow.css` y los bloques `<style>` por diapositiva. Sin autoavance ni indicador de página. **Aceptación:** sección sobre `ds-carousel` + `ds-hero` sin hojas Dawn ni `slideshow-component`; ficha a `migrated` y `sections/slideshow.liquid` en `GUARDED_FILES`. **No se verifica:** Preview (C01). Las alturas, las 9 posiciones, la caja de texto y el velo vuelven solo si U6 sale adelante por `image-banner` | nuevo `slideshow-carousel`: 3 diapositivas; sin `slideshow-component` ni hojas Dawn; `data-plt-carousel` sin intervalo; cada diapositiva `d-hero plt-hero` con `h2`; primera imagen sin `lazy` y el resto `lazy`; botones anterior/siguiente con nombre accesible; «siguiente» lleva a la diapositiva 2; diapositivas a todo el ancho a 375 y 1440 px; sin desbordamiento horizontal | ✓ (decisión 2026-12-06) |
| C43 | 06 | `multirow` | nuevo | ✓ |
| C50 | 07 | `main-cart-items` + `main-cart-footer` → Cart Summary | `cart-page-shell`, `cart-footer-alpine-free` | ✓ |
| C60 | 08 | `rich-text` + `main-page` → `plt-prose` | nuevo | ✓ |
| C61 | 08 | `collapsible-content` → Disclosure/FAQ | `collection-seo-faqs` | ✓ |
| C62 | 08 | Location/región → `plt-location-card` | `location-map-schema` | ✓ |
| C70 | 09 | login, register, reset y activate (mismo patrón, ~650 líneas) | nuevo `customer-forms` | ✓ |
| C71 | 09 | `main-addresses` + `main-account` | nuevo | ✓ |
| C72 | 09 | `contact-form` | nuevo | ✓ |

### Ola U — Requiere cambio en el DS (U → merge humano → P → I)

| ID | Tipo | Alcance | Veredicto |
| --- | --- | --- | --- |
| U1 | U | Carrusel solo móvil y 5 tamaños de encabezado en el contrato (hoy ausentes de `components.md`). Consumidores de los 5 tamaños: `multicolumn` (C44) el bloque `title` de `featured-product` (`heading_size` `h2`/`h1`/`h0`/`hxl`/`hxxl`, pendiente desde C13d) y el encabezado de `related-products` (pendiente desde C31c). Consumidor del carrusel solo móvil (y solo escritorio): los sliders de `featured-collection` (`swipe_on_mobile`/`enable_desktop_slider`, pendientes desde C31b) | ✓ en el DS |
| P1 | P | Pin al merge de U1 | ⛓ U1 + H3 |
| C44 | I | `multicolumn` + `multicolumn-2x2`; retirar SliderComponent y `plt-carousel-compat.css` | ⛓ P1 |
| U2 | U | Variante oscura y superficies semánticas de sección | ✓ en el DS |
| P2 + C80 | P, I | Pin y retirada de overrides de superficie Shopify | ⛓ U2 + H3 |
| U3 | U | Variantes de layout de Product Gallery que hoy solo cubre la galería legacy: rejilla `stacked`/`columns` en escritorio y móvil sin miniaturas o en dos columnas (`main-product`: `product.lingerie-product`, `product.promocional-product`). Propuesta de C12b | ⛓ decisión humana: añadir las variantes al DS o retirar esas opciones del schema/templates |
| U4 | U | Indicador de página en el Carousel DS (estilos `dots`/`counter`/`numbers` de `pagination_style`) y comportamiento de páginas para listas cargadas por Section Rendering. Propuesta de C13c: `main-product` complementarios con más productos que `products_per_page` siguen con `slideshow-component` y `component-complementary-products.css` | ⛓ decisión humana: añadir el indicador al DS o retirar `pagination_style` del schema |
| P4 + C13e | P, I | Pin de U4; complementarios de varias páginas sobre el Carousel DS y retirada de `component-complementary-products.css` | ⛓ U4 + H3 |
| P3 + C12c | P, I | Pin de U3; `main-product` siempre con el adaptador DS y retirada de `product-media-gallery` y sus dependencias (`media-gallery.js`, `product-thumbnail`, `product-media-modal`) | ⛓ U3 + H3 |
| U5 | U | PredictiveSearch legible en temas con la escala raíz de Dawn: campo y títulos de opción con un mínimo en px (como el 14 px de las etiquetas de CTA y del megamenú en el tema), miniatura de 40 px, `text-decoration: none` en `.predictive-search__link` y `overflow-wrap` en los títulos largos. Propuesta de C21 | ⛓ decisión humana: U5 frente a adoptar `scoped-preflight` y retirar la escala raíz en el tema |
| P5 + C21 | P, I | Pin de U5; reanudar C21 con su parche | ⛓ U5 + H3 |
| U6 | U | Variantes de Hero para `image-banner`: alto según la proporción de la media (`adapt`) y alturas mínimas, posición (9) y alineación del contenido en escritorio y móvil, caja de texto sobre una superficie, intensidad del velo (0–100 %), dos medias y media apilada con el texto debajo en móvil, variante solo media sin encabezado, estilos de texto y encabezado en rich text inline (los 5 tamaños son U1). Propuesta de C40 | ⛓ decisión humana: añadir las variantes al DS o recortar el schema de `image-banner` al Hero |
| P6 + C40 | P, I | Pin de U6; `image-banner` sobre el Hero DS y retirada de `section-image-banner.css` en la sección | ⛓ U6 + H3 |
| U7 | U | Variantes de SplitCta para `image-with-text`: superficie de la sección y de la caja de contenido (esquemas claros/oscuros, junto a U2), alto según la proporción de la media (`adapt`) y alturas `small`/`medium`/`large`, ancho de la media en escritorio (3), posición vertical y alineación del contenido en escritorio y móvil, contenido solapado sobre la media, acción secundaria y varias acciones, antetítulo de texto (no solo `d-badge`) y cuerpo en rich text; composición por slots para los bloques ordenables del editor (los 5 tamaños de encabezado son U1). Propuesta de C41 | ⛓ decisión humana: añadir las variantes al DS o recortar el schema de `image-with-text` al SplitCta |
| P7 + C41 | P, I | Pin de U7; `image-with-text` sobre el SplitCta DS y retirada de `component-image-with-text.css` en la sección (`multirow` la sigue cargando hasta C43) | ⛓ U7 + H3 |
| U8 | U | Variante de Carousel para `slideshow` (autoavance con pausa en todos los anchos, indicador de página, diapositivas Hero con las variantes de U6). Propuesta de C42 | ✗ descartada (decisión de WP-06, 2026-12-06): `slideshow` se recorta al Carousel y al Hero actuales (C42) y las anulaciones de estilo por diapositiva se retiran del schema |
| P8 + C42 | P, I | Pin de U8 y `slideshow` sobre el Carousel y el Hero DS | ✗ descartada con U8; C42 se ejecuta en la Ola 1 con alcance recortado |
| U9 | U | Color del Hero sobre media en el tema `playlovetoys`: el titular toma la regla de elemento `h1`–`h4` (`--plt-color-neutral`) y la acción outline la regla `a` (`--plt-color-accent`, sin capa, por encima de `d-btn` en la capa daisyUI), en lugar del color claro que `.plt-hero--media .plt-hero__content` da al contenido, así que sobre la imagen y el velo quedan oscuros (el cuerpo sí sale claro). Comprobar también qué fondo debe ganar sin media (`patterns.css` pinta `warning` y `themes/playlovetoys.css` el degradado; en el build del tema gana `warning`). Propuesta de C42 (harness `slideshow-carousel`) | ✓ en el DS |
| P9 | P | Pin al merge de U9; actualizar en `slideshow-carousel` la aserción que hoy fija el color neutro del titular sobre la media | ⛓ U9 + H3 |

### Ciclos recurrentes

- **V-n** — Tras cada lote de merges, ejecutar C01 sobre las fichas `migrated` del lote (4 locales × 5 viewports); adjuntar evidencia y pasar a `verified`. ✓ Solo lectura + PR de docs.
- **R-n** — Un asset Dawn por ciclo cuando `inventory:ds` muestra cero consumidores; gates + harness. ✓
- **WP-11 release** — Humano: stage y main requieren aprobación de Alejandro. No es un ciclo de agente.

## 6. Concurrencia

- Los ciclos marcados (CSS) y los de tipo P tienen **escritor único** y no corren a la vez: en #110, #117, #119 y #128 hubo que reconstruir `assets/theme.css` por conflicto.
- Máximo un ciclo activo por WP, para no chocar en el doc del WP ni en la misma ficha del registro.
- Todo ciclo que tocó `styles/global.css` reconstruye `theme.css` tras el rebase.

## 7. Propuestas rechazadas en la validación

| Propuesta | Falla | Resolución |
| --- | --- | --- |
| «Migrar la PDP completa», «Migrar la homepage» | E3 | Divididas en C12/C13 y C40–C44 |
| «Multicolumn con 5 tamaños y swipe» | E1 | Cadena U1 → P1 → C44 |
| «Marcar `verified` al implementar» | E4 | Separado en V-n |
| «Retirar Dawn de golpe» | E3 y regla de retirada por consumidor | R-n |
