# Plan vigente de migración al PLT Design System

**Fecha:** 2026-12-03 · **Rama de integración:** `dev-ai` · **Baseline inspeccionado:** `dce62246d21db3f41366a548a2e4f899858af4f2`.

Este documento gobierna el trabajo restante. Sustituye las prioridades operativas del [plan histórico de port](ds-port-plan.md), que conserva el historial. La [arquitectura de presentación](ds-architecture.md) es el contrato normativo.

## Objetivo y alcance

Migrar todos los componentes visuales activos de PLT-liquid-theme al PLT-design-system (DS), incluidos páginas, bloques, snippets y controles compartidos, sin alterar innecesariamente las funciones de Shopify. La misma biblioteca debe ser reutilizable en Hydrogen. El DS es la única fuente de verdad de color, tipografía, geometría, espaciado, elevación, estados y variantes. Liquid adapta datos, composición y eventos; Shopify aporta contenido, configuración funcional, mercados y operaciones comerciales.

No introducir un segundo sistema visual local. Si falta una capacidad reutilizable, implementarla y probarla en PLT-design-system, y después consumir su revisión aprobada en Liquid. Los ajustes de contenido del editor se conservan; los de presentación seleccionan variantes del DS, no redefinen tokens arbitrariamente. Preservar schema e IDs de secciones/bloques salvo migración explícita, compatible y documentada. Inventariar superficies de terceros y controles nativos Shopify; no declararlos conformes sin evidencia.

## Baseline y evidencias

- PR [#68](https://github.com/PlayLoveToys/PLT-liquid-theme/pull/68), merge `02946b8`: tema `playlovetoys.css`, multicolumn con d-card/d-btn/Tailwind y carga de Fredoka/Roboto Condensed.
- PR [#69](https://github.com/PlayLoveToys/PLT-liquid-theme/pull/69), merge `dce6224`: autoridad visual documentada, colores de marca/semánticos del DS, tipografía global, comprobación de compilación exacta y guardas progresivas. Gates de GitHub: success en ambos merges; branch-flow se omite en push. Esto no equivale a QA visual.
- Dependencia instalada: `@playlovetoys/platform#bad8290`. Candidato observado: DS main `22ddc7502f3eae1a15c8e69eb49ab79afb6318d6`, siete commits por delante; validar la revisión antes de fijarla, sin asumir que todos los adaptadores son compatibles.
- Excepciones: superficies/texto de Shopify hasta disponer de variante oscura DS, adaptador de enlaces del header, SliderComponent de Dawn para swipe móvil de multicolumn. Auditar también tokens merchant de botones y ancho de página, estilos de secciones y escalas tipográficas. El schema multicolumn admite h2/h1/h0/hxl/hxxl, pero el render migrado solo distingue dos tamaños.
- El inventario inicial no es exhaustivo. Los 31 archivos de formularios y 41 casos de harness son cifras históricas, a recalcular con la rama actual. No hay evidencia de estilos computados ni de QA completo en Shopify Preview en este baseline.

## Paquetes y dependencias

Los identificadores WP-DS-01..09 del diagnóstico anterior eran preliminares. A partir de este documento se usa la serie WP-01..11: WP-01 corresponde al WP-DS-01 del PR #69; WP-02 es un nuevo paquete habilitador de actualización de dependencia. No se renombra el historial de PRs. Los estados son de planificación, no de aceptación.

| WP | Prioridad | Estado inicial | Dependencias | Entregable |
|---|---|---|---|---|
| WP-01 Autoridad visual | P0 | Parcial (#69) | Ninguna; cierre coordinado con WP-02 | Contratos, inventario, excepciones y guardas |
| WP-02 Actualizar DS | P0 | Pendiente | Baseline WP-01; validar candidato | Pin y artefactos sincronizados |
| WP-03 PDP | P1 | Pendiente | WP-02; tokens/variantes necesarios | PDP DS funcional |
| WP-04 Shell | P1 | Pendiente | WP-02; superficies DS | Header/nav/búsqueda/footer DS |
| WP-05 Colecciones/búsqueda | P1 | Pendiente | WP-02; contratos compartidos WP-03/04 según necesidad | Catálogo DS |
| WP-06 Homepage/secciones | P1 | Pendiente | WP-02; carrusel/tipografía DS | Secciones reutilizables |
| WP-07 Carrito | P1 | Pendiente | WP-02; coordinar contratos de compra WP-03 | Carrito DS |
| WP-08 Editorial | P2 | Pendiente | WP-02; primitivas compartidas | Blog, artículos, FAQ y páginas |
| WP-09 Formularios/cuentas | P2 | Pendiente | WP-02; controles DS | Formularios y cuenta DS |
| WP-10 Retirar Dawn | P2 | Pendiente | Consumidores migrados/verificados por activo | Cero dependencias visuales Dawn activas |
| WP-11 Release | Gate | Pendiente | WP-01..10 cerrados | Evidencia integral y promoción autorizada |

WP-01 y WP-02 pueden avanzar en paralelo: no bloquear la adopción del candidato mientras se diseñan variantes faltantes. Cualquier nueva capacidad upstream exige actualización del pin y pruebas de consumidores. WP-03..09 se pueden paralelizar por módulos una vez estabilizados los contratos; serializar cambios del lockfile, bundle y CSS generado para evitar conflictos.

### WP-01 — Completar autoridad visual

- DS: auditar/implementar variantes clara y oscura, superficies semánticas de sección, mapeo de cinco tamaños de encabezado y carrusel responsive solo móvil si no están cubiertos por el contrato existente.
- Liquid: eliminar overrides de superficies/texto, estilos de botones merchant y otros tokens visuales residuales después de validar reemplazos; retirar el adaptador del header y SliderComponent al migrar sus consumidores. Conservar variantes de contenido e integración comercial.
- Completar el [registro de migración](ds-migration-registry.json) con todas las secciones, bloques, snippets, templates, assets, dependencias transitivas y componentes alcanzables; distinguir activo, opcional y sin referencias.
- Actualizar documentación, guardas CI y trazabilidad de excepciones (motivo, responsable funcional, WP de retirada, prueba de cierre).
- Aceptación: DS controla estilos computados en superficies claras/oscuras; no hay overrides no autorizados; cada excepción tiene plan de eliminación y ningún estado verificado carece de evidencia.

### WP-02 — Actualizar dependencia

- Revisar diff bad8290..22ddc75, contratos, builds y pruebas upstream. Seleccionar commit inmutable aprobado y actualizar package.json y lockfile.
- Ejecutar npm ci, npm run sync:plt, npm run build:css, npm run check:plt y gates completos.
- Validar que los adapters vendorizados y el bundle corresponden al pin; no editar artefactos sincronizados manualmente.
- Adoptar en paquetes posteriores los adaptadores disponibles: plt-navbar, plt-megamenu, plt-predictive-search, plt-product-gallery, plt-buy-bar, plt-quick-view, plt-swatch, plt-cart-line, plt-article-card, plt-collection-card, plt-footer, plt-newsletter, plt-prose, plt-market-selector, plt-trust-bar y los controles ya existentes. Validar su contrato, no asumir que su presencia implica integración completa.
- Aceptación: instalación reproducible, pin único, sincronización exacta y gates aprobados; prueba de humo antes de sustituir consumidores.

### WP-03 — PDP y compra

- Migrar main-product, featured-product, product-media-gallery, product-variant-picker/options, swatch, buy-buttons, price y productos complementarios a Product Detail, plt-product-gallery, plt-variant-picker, plt-swatch, plt-quantity-selector, plt-buy-bar, FAQ/Disclosure, Product Grid y primitivas comerciales.
- Conservar IDs de variante, eventos de selección, URL, precios dinámicos, agotados, cantidad válida, inventario, media (imagen/video/modelo cuando proceda), checkout dinámico, mensajes de error y estado de carrito. Conservar integraciones comerciales y traducciones.
- Aceptación: producto simple/multivariante/agotado, variante por URL, cambio de media/precio/disponibilidad, añadir al carrito y compra rápida, teclado y responsive. Extender harness main-product-pdp-shell, main-product-quantity y pdp-gallery-mobile-overflow; capturar Preview real.

### WP-04 — Header, navegación y footer

- Migrar header, header-drawer, header-dropdown-menu, header-mega-menu, header-search, predictive-search, footer, localización y promociones a plt-navbar, plt-megamenu, Drawer, plt-predictive-search, plt-market-selector, plt-footer, plt-newsletter y Promo Strip.
- Preservar menús Shopify, links locales, búsqueda, teclado/foco, estados de drawer, contador de carrito y selección país/idioma. Retirar plt-header-nav-compat.css cuando no tenga consumidores.
- Aceptación: navegación completa en escritorio/móvil; búsqueda con/no resultados, cambio de mercado, navegación por teclado y footer en superficie clara/oscura.

### WP-05 — Colecciones y búsqueda

- Migrar main-collection y variantes (incl. sanity), collection-list, featured-collection, related-products, main-search, card-product, card-collection, filtros y precio a Product Grid, Product Card, Collection Card, Filter Bar, Sort Select, Pagination y Quick View.
- Conservar facetas, filtros aplicados, orden, paginación, URLs, consulta, disponibilidad, quick add y SEO. Mantener semántica de enlaces.
- Aceptación: colección con/sin resultados, múltiples filtros, orden, paginación, búsqueda y quick view; pruebas de estados y grids responsive.

### WP-06 — Homepage y secciones reutilizables

- Completar multicolumn: cinco tamaños de encabezado, carrusel móvil DS, imágenes Shopify/Cloudinary, enlaces, schema y breakpoints documentados. No duplicar secciones para Luxury Brands y Our Values.
- Migrar multicolumn-2x2, slideshow (Carousel), image-banner (Hero), image-with-text (Split CTA), multirow, featured-blog (Editorial Card); auditar a-logo-motto y a-matrix. Reusar/crear upstream composiciones de logos y valores cuando el contrato lo requiera.
- Aceptación: 13 logos y enlaces, tres tarjetas de valores, media aspect-ratio, variantes de columnas 1..6, swipe móvil, modos de fondo, cinco tamaños de título y todos los templates que consumen multicolumn (incl. 404, lista de colecciones, región/ubicación). Añadir harness específico.

### WP-07 — Carrito y transacciones

- Completar main-cart-items, main-cart-footer, drawer y cart-item-b con plt-cart-drawer, plt-cart-line, Cart Summary, Quantity Selector e Incentive Bar.
- Mantener Shopify como motor de carrito/checkout; verificar moneda, descuentos, cantidades, eliminar líneas, estados vacíos y errores, sincronización drawer/página, regalos y checkout.
- Aceptación: flujos de carrito reproducibles en mercados operativos sin romper contratos de eventos ni integraciones.

### WP-08 — Editorial y contenido

- Migrar main-blog, main-article, variantes masonry, rich-text, collapsible-content, páginas, FAQ, location/región y snippets editoriales a plt-article-card, plt-prose, plt-location-card, Breadcrumbs, FAQ y Section Header.
- Conservar contenido traducido, metadatos, canonicals/hreflang, encabezados semánticos, JSON-LD, paginación y enlaces.
- Aceptación: render de blog/artículo/página/FAQ, imágenes y texto largo, enlaces y SEO intactos; revisar contenido proveniente de apps sin asumir control de su CSS.

### WP-09 — Formularios y cuentas

- Recalcular inventario histórico de 31 archivos. Migrar inputs, selects, radios, checkboxes, labels, errores y estados de login, registro, reset, direcciones, contacto, newsletter, comentarios y cuentas a primitivas DS.
- Mantener nombres de campos, accesibilidad, endpoints, validaciones nativas y comportamiento de Shopify. Delimitar checkout/cuentas alojados externamente.
- Aceptación: flujos válidos e inválidos y mensajes traducidos; teclado, foco y contraste.

### WP-10 — Retirar Dawn progresivamente

- Construir grafo de referencias Liquid/CSS/JS, incluyendo imports, assets diferidos, referencias dinámicas, snippets, scripts y templates no principales.
- Retirar base.css, component-*.css y section-*.css heredados, compat CSS, resets y overrides una vez que no existan consumidores activos ni contratos necesarios. No borrar por nombre solamente.
- Activar preflight/adaptador Shopify DS cuando las pruebas lo permitan. Mantener únicamente JS necesario para integración comercial hasta disponer de sustituto probado; registrar su razón, alcance y ausencia de autoridad visual.
- Aceptación: cero CSS visual Dawn activo en superficie controlada; cero excepciones visuales; ningún asset eliminado conserva referencias activas. Pruebas integrales sin fallback legacy.

### WP-11 — QA integral y release

- Validar EN-CA, FR-CA, EN-US, ES-US; viewports 375, 768, 990, 1024 y 1440 px; teclado, foco, contraste, estados interactivos, editor y fuentes realmente cargadas.
- Capturas y estilos computados en Shopify Preview con identificación de revisión del theme, locale, URL/template, viewport y fecha. No declarar PASS visual a partir de mocks.
- Validar comercio (PDP, carrito, checkout), SEO (indexación, paginación, hreflang, JSON-LD), accesibilidad y rendimiento contra baseline, sin degradación no justificada.
- Todos los gates aprobados, no incidencias bloqueantes; manifest con cobertura total. Promoción dev-ai -> stage -> main con aprobación humana para stage y main según AGENTS.md.

## Registro y criterio de aceptación por componente

Estados: pending, partial, migrated, verified, blocked. `migrated` significa implementación completada y revisada estáticamente; `verified` requiere pruebas funcionales y evidencia visual real además de CI. Los bloqueados llevan motivo y dependencia. El registro inicial es deliberadamente parcial: completar antes de calcular un porcentaje de cobertura.

Cada elemento debe tener ruta/ID, consumidores, contrato DS, dependencias visuales y funcionales heredadas, WP, estado, referencia de PR/commit y evidencia. Requisitos: componentes/primitivas/tokens oficiales; sin redefiniciones visuales locales ni CSS visual Dawn; comportamiento Shopify y contenido del editor conservados; render, responsive y estados probados; guardas CI; Preview verificado. Registrar excepciones de terceros por separado.

## Calidad y gates

Mantener check:plt, check:theme-css (recompilación exacta), check:theme-schemas, check:tailwind-arbitrary, check:no-legacy, test:templates, test:templates:ci, check:theme-check, test:harness y check:branch-flow donde aplique. No flexibilizar baselines para hacer pasar un PR; identificar y resolver o justificar explícitamente warnings nuevos.

Implementar check:ds-authority (tokens/estilos no autorizados, excepciones explícitas), check:ds-coverage (registro vs inventario y dependencias transitivas, sin regresión de componentes migrados), y test:visual-regression (Playwright/harness reproducible y evidencia Preview). Añadir pruebas específicas por paquete; los controles nuevos todavía no existen. Ejecutar gates locales y CI. Un harness verde no sustituye la evidencia real de Preview.

## Orden de trabajo inicial

| Orden | Actividad | WP |
|---|---|---|
| WO-001 | Completar inventario y manifiesto, contrastar estado actual | WP-01 |
| WO-002 | Validar candidato DS y actualizar pin/lockfile | WP-02 |
| WO-003 | Sincronizar adapters y bundle, compilar CSS | WP-02 |
| WO-004 | Gates y regresión aislada del bump | WP-02 |
| WO-005 | Cerrar excepciones visuales con capacidades upstream y pruebas | WP-01 |
| WO-006 | Migrar PDP con contratos DS y pruebas comerciales | WP-03 |

WP-04..09 se despachan después de estabilizar sus dependencias. Cada orden debe indicar alcance, repositorio, rama, criterios, pruebas y evidencia. Eliminar activos heredados por consumidor, no de golpe.

## Gobernanza y finalización

Partir del HEAD actualizado de dev-ai, usar una rama aislada por paquete o incremento coherente y abrir PR a dev-ai. Si hay cambios upstream, aprobar el PR en DS antes de actualizar el pin consumidor. No modificar stage/main sin aprobación humana ni forzar ramas compartidas. Integrar cambios de docs/registro junto con cada PR.

Objetivo final: 100% de componentes visuales activos bajo control de PLT inventariados y verificados con DS; cero CSS visual Dawn activo y cero overrides/excepciones visuales no resueltos; 4/4 locales verificados; CI y QA aprobados. Las superficies de terceros fuera del control del tema se documentan, no se cuentan como migradas. Los porcentajes se calculan a partir del inventario completo, no de muestras. No se promete calendario ni release antes de validar dependencias y alcance.

## Seguimiento de ejecución

- [WO-001 — inventario y grafo](ds-inventory-wo-001.md): PRs #71/#72 integrados; clasificación aún parcial.
- [WP-02 — validación de candidato](ds-wp-02-candidate.md): prueba aislada de pin inmutable, sin cambiar todavía la dependencia efectiva.

- WP-02: candidato corregido validado en PR #73 y DS #27 integrado. Adopción efectiva del SHA aprobado pendiente de commit generado y gates de integración; ver [evidencia](ds-wp-02-candidate.md).

- PR #74 integrado: pin efectivo `5e710b6`, lockfile, 28 artefactos compartidos y CSS sincronizados; CI del commit definitivo PASS. Se retira el workflow temporal de adopción. WP-02 pendiente únicamente de comprobaciones post-merge/Preview; WP-03 puede iniciar implementación sobre el pin estable. Mantener WP-01 y WO-001 abiertos hasta completar sus criterios.

- WP-03 initiated: [PDP migration increments](ds-wp-03-pdp.md), first description adapter using plt-prose; acceptance pending CI and Preview.
- WP-03.3d: [Dropdown Swatches](ds-wp-03-dropdown-swatches.md) uses the pinned DS renderer with Shopify native selection; revision-matched Preview and the WP-03.3e bridge remain pending.
