# WO-001 — Inventario reproducible del Design System

Baseline: de6a05f985bc7e5fb4dea39ce02e0ff190c5adaf. El PR #70 ya está integrado.

## Resultado de la enumeración Git

| Directorio | Archivos |
|---|---:|
| assets | 203 |
| blocks | 36 |
| config | 2 |
| layout | 2 |
| sections | 63 |
| snippets | 94 |
| styles | 3 |
| templates | 47 |
| Total | 450 |

[Inventario de rutas](ds-file-inventory.json): enumeración completa de los directorios indicados en el commit de partida. [Registro de componentes](ds-migration-registry.json): 27 fichas iniciales, no una medida de cobertura. No hay evidencia de QA visual nueva.

## Reproducir análisis estático

Desde raíz del repositorio:

```sh
npm run inventory:ds -- --self-test
npm run --silent inventory:ds > /tmp/plt-ds-reference-graph.json
```

El escáner enumera archivos, referencias literales Liquid a snippets/secciones/assets, grupos y templates JSON, imports relativos CSS/JS, consumidores candidatos y señales de markup/estilos. Excluye el contenido de bundles generados de la búsqueda, pero los enumera como archivos. El escaneo es heurístico: nombres dinámicos, expresiones de editor, bloques de apps, referencias construidas, imports de paquetes, selectores de JS y estilos en cascada requieren revisión manual. Puede producir falsos positivos y omisiones. Secciones deshabilitadas se conservan como referencias configuradas; una ruta sin referencias literales no es necesariamente un archivo muerto. No borrar nada a partir de este resultado.

## Cierre pendiente

1. Ejecutar el escáner sobre el checkout real y guardar evidencia del resultado de CI (artifact, si el workflow lo permite).
2. Revisar unresolved/dynamic, layout/section groups, app y theme blocks, referencias transitivas, configuración de tienda y scripts; contrastar con Shopify Preview.
3. Clasificar todo componente alcanzable por contrato DS, WP y dependencia visual/funcional. Separar archivos de datos, assets no visuales, terceros y componentes visuales.
4. Actualizar el registro con evidencia y solo entonces marcar inventory_complete true. Definir el denominador antes de medir cobertura.

Esta entrega es el primer incremento de WO-001. No cambia Liquid/CSS del storefront, no actualiza el pin y no autoriza retirada de Dawn.


## Revisión incremental sobre `dev-ai` @ `376fbbd`

El escáner local, ejecutado sobre `376fbbdfcdf3da0b9f3c8fef1ff78fb0f21a4c0a`, enumera 464 archivos: assets 165, blocks 36, config 2, layout 2, sections 69, snippets 140, styles 3 y templates 47. Detecta 722 aristas, 136 entradas dinámicas/ambiguas y una referencia literal no resuelta: `snippets/section-appearance.liquid` renderiza condicionalmente `contrast-override`, ausente del checkout. `sections/marquee.liquid` invoca la rama `contrast`; no se ha demostrado que la condición de colores personalizados se active en tienda ni su impacto. Comprobar schema y datos del editor antes de corregirla. Las entradas dinámicas comprenden 97 bloques, 20 theme/app blocks, 12 renders, dos `asset_url`, un `inline_asset_content` y cuatro imports externos/de paquete. Son candidatos heurísticos, no errores ni cobertura.

### Dependencias que impiden una retirada global

- `layout/theme.liquid` carga `theme.css`, importa `base.css` en `layer(legacy)` y carga `a-plt-custom-style.css` y `plt-carousel-compat.css` sin capa. Las reglas normales sin capa tienen prioridad sobre las capas; cambiar orden o capa altera la cascada. `layout/password.liquid` tiene carga distinta y debe probarse por separado.
- `styles/global.css` construye `assets/theme.css` desde el DS y fuentes del tema; contiene compatibilidad de grid y slider. `build:css` convierte rem a px tras compilar, mientras `watch:css` no lo hace. No editar el bundle generado.
- `base.css` aún aporta, entre otros, grids y utilidades Dawn, `.hidden` con `!important`, challenge y botones de pago Shopify. `a-plt-custom-style.css` afecta a `.shopify-block`, artículos, tarjetas y facetas; revisar sus selectores y consumidores, no solo sus cargadores.
- `plt-carousel-compat.css` sigue afectando a `sections/collection-list.liquid` y `blocks/b-carousel.liquid` a través de `snippets/ds-carousel.liquid`. EX-3 sigue abierta; EX-4 impide subir la raíz sin revisar todos los CSS rem heredados.
- `snippets/avada-defer-css.liquid` acepta nombres de asset variables y `snippets/icon-accordion.liquid` construye nombres de iconos. Los bloques de editor y apps, `content_for_header`, configuración y contenido almacenados en Shopify pueden aportar dependencias no visibles en el repositorio. Una ruta sin referencia literal no es prueba de eliminación segura.

El DS fijado en `package.json` y `package-lock.json` es `00b5c04a9b173d457ea778d7756bc96bb3660a40`; `current_dependency` del registro conserva el dato histórico P6, no el pin actual. Debe reconciliarse junto con procedencia y evidencia, sin inventar un PR. El registro sigue incompleto; no se han actualizado estados ni consumidores de forma automática. Las carencias candidatas ya documentadas incluyen quick add bulk, controles y compatibilidad de escala raíz: verificar el contrato del pin actual y sus issues antes de afirmar que faltan upstream.

**Gates locales de esta revisión:** con Node 24.22.0 y `npm ci`, pasan `check:plt` (34 artefactos), `check:theme-css`, `check:tailwind-arbitrary`, `check:theme-schemas`, `test:templates:ci` (43/43), `test:harness` (99/99), `check:no-legacy`, y los self-tests de `inventory:ds`, `check:branch-flow` y `check:location-pages`. `check:theme-check` falla: 50 errores y 828 warnings frente a la baseline 6/362; no se ha determinado la causa ni se ha rebajado la guarda. Estos resultados no demuestran equivalencia visual ni pruebas de tienda.

**Siguiente secuencia dentro de WO-001/WP-01..11:** resolver o clasificar la referencia condicional; revisar JSON, schemas, estilos dinámicos, consumidores transitivos y datos reales de tienda por familia; contrastar carencias con el DS fijado; realizar incrementos por consumidor con tests, locales, accesibilidad y rendimiento; verificar en Shopify Preview asociado a revisión, mercados y viewports antes de retirar dependencias o cerrar WP-11. Esta revisión no es una auditoría semántica exhaustiva ni prueba visual.

## Evidencia CI — 2026-12-03

PR #71 integrado en `c2eced49b868691720e122e8cf190d3f1f7fca58`. [CI del PR](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47175632987): success; [CI post-merge](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47176047003): success. Se descargó e inspeccionó el [artefacto del grafo](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47175632987/artifacts/15761895000) (ID 15761895000).

| Métrica estática del escáner inicial | Resultado |
|---|---:|
| Archivos | 450 |
| Referencias literales resueltas | 755 |
| Rutas candidatas alcanzables | 334 |
| Rutas referenciadas sin raíz alcanzable | 13 |
| Sin referencia literal | 103 |
| Referencias no resueltas | 3 |
| Entradas dinámicas/ambiguas (incluyen falsos positivos) | 187 |

154 archivos Liquid candidatos alcanzables de sections, snippets y blocks: 44 con señal DS sin señal Dawn, 13 con ambas, 16 solo con señal Dawn, 81 sin ninguna de las dos. Estas señales son heurísticas, no determinan conformidad; por ejemplo, un archivo sin señal Dawn puede cargar CSS heredado o delegar en un snippet. Hay 54 CSS bajo assets candidatos alcanzables (incluye theme.css y otros estilos; no todos son Dawn). Los activos con más consumidores directos incluyen component-card.css (12), component-price.css (9), customer.css (7), component-slider.css y component-newsletter.css (5 cada uno).

### Hallazgos y acciones

- El escáner inicial confundió texto HTML y prosa con llamadas Liquid (p. ej. `<section class=...`); limitar llamadas render/include/section/sections al interior de tags Liquid, incluidas sentencias de bloques liquid, y añadir prueba de regresión. Las 187 entradas no representan 187 dependencias reales pendientes. Recalcular tras CI.
- Resolver las referencias a assets/icon-error (main-password-header) y assets/icon-3d-model (product-media); verificar si requieren extensión .svg, sin modificar aún sus consumidores.
- Revisar la sección deshabilitada AA-Banner-HTML-copy en templates/metaobject/region.json: no existe el archivo referido. No eliminar configuración sin validar su propósito.
- Separar bloques locales declarados en schemas, bloques de tema y app blocks; la falta de un archivo blocks/<type>.liquid no demuestra un defecto.
- Priorizar consumidores compartidos de card/price (WP-03/05), navegación (WP-04), slider (WP-06) y formularios (WP-09); conservar el CSS hasta cerrar dependencias transitivas.
- Revisar las 103 rutas sin referencia literal antes de considerar cualquier retirada. Completar clasificación semántica y prueba de Preview.

WO-001 sigue parcial. Se acepta la evidencia de ejecución del inventario inicial, no el porcentaje de conformidad DS. El siguiente incremento debe revisar el grafo refinado y completar fichas/consumidores antes de cerrar el inventario.


## Grafo refinado — PR #72

Fuente: CI post-merge [47176687067](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47176687067), success, commit `ebe2fb95f6485ea741cc9e8055aba2ea89ab4542`. Artefacto [15760608843](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47176687067/artifacts/15760608843), descargado y leído.

- 450 archivos; 755 aristas resueltas; 334 candidatos alcanzables, 13 referenciados sin raíz alcanzable, 103 sin referencia literal.
- 139 entradas dinámicas (48 menos que las 187 iniciales): 102 tipos de bloque, 19 referencias a bloques de tema/app, 11 renders, 3 asset_url, 3 imports externos/de paquete y 1 inline_asset_content.
- 3 referencias no resueltas: icon-error, icon-3d-model, y la sección deshabilitada AA-Banner-HTML-copy en región. Este incremento corrige las dos referencias de iconos añadiendo .svg; el nuevo grafo debe confirmar la corrección. No elimina la sección deshabilitada.
- 154 archivos Liquid de sections/snippets/blocks candidatos alcanzables: 44 con señal DS sin señal Dawn, 13 con ambas, 16 solo con señal Dawn y 81 sin ninguna. Son indicadores, no pruebas de conformidad. Los 55 CSS candidatos alcanzables incluyen 54 bajo assets y 1 bajo styles; no todos son Dawn.
- Bloques locales de sección y apps externas deben distinguirse de bloques de tema; los 139 casos no son automáticamente errores. No declarar rutas muertas o cobertura DS verificada a partir de estos datos.

WO-001 sigue parcial en clasificación semántica y dependencias dinámicas; WP-02 puede comenzar en paralelo según el plan.

## Inventario recalculado sobre HEAD — ciclo C00 (2026-12-05)

Commit: `b16d66dcd5af33d32156e89ca6f2f5685c4f6984` (`dev-ai`, PR #137 merged). Pin DS: `920198b`. Ejecución local con `node scripts/inventory-ds.mjs` (stdlib, sin dependencias instaladas); self-test PASS.

### Métricas estáticas (delta vs. grafo refinado de PR #72 sobre 450 archivos)

| Métrica | PR #72 (de6a05f-era) | C00 (b16d66d) |
|---|---:|---:|
| Archivos en raíces del escáner (assets/blocks/config/layout/sections/snippets/styles/templates) | 450 | 470 |
| assets / blocks / config / layout / sections / snippets / styles / templates | 203 / 36 / 2 / 2 / 63 / 94 / 3 / 47 | 201 / 36 / 2 / 2 / 64 / 115 / 3 / 47 |
| Aristas resueltas | 755 | 742 |
| Rutas candidatas alcanzables | 334 | 331 |
| Referenciadas sin raíz alcanzable | 13 | 16 |
| Sin referencia literal | 103 | 123 |
| Referencias no resueltas | 3 | 0 |
| Entradas dinámicas/ambiguas | 139 | 134 |

- Las 3 referencias no resueltas desaparecen: `icon-error`/`icon-3d-model` ya resuelven con `.svg` y la sección deshabilitada `AA-Banner-HTML-copy` ya no figura como no resuelta.
- Entradas dinámicas por tipo (134): bloques de sección `blocks` 96, theme/app blocks 19, `render` dinámico 11, `asset_url` 3, import externo/paquete 4, `inline_asset_content` 1.
- Liquid candidato alcanzable de sections/snippets/blocks: 155 archivos (antes 154). Señales heurísticas: 61 solo DS, 13 ambas, 11 solo Dawn, 70 sin señal (antes 44/13/16/81). Los contadores de señal no prueban conformidad.
- CSS candidato alcanzable: 49 bajo `assets/` + `styles/global.css` (antes 55 candidatos). Consumidores directos más altos: `component-price.css` (9), `component-card.css` (8), `customer.css` (7), `component-slider.css` (5), `template-collection.css` (4), `component-accordion.css`/`component-deferred-media.css`/`component-facets.css`/`component-newsletter.css`/`component-rating.css` (3 cada uno).
- `styles/plt/variant-picker.css` y `styles/plt/web-components.css` siguen sin referencia literal (se cargan desde el bundle/sincronización, no por import Liquid).
- Consumidores de cada ficha del [registro](ds-migration-registry.json) completados desde el grafo (33 fichas). Cinco secciones no tienen referencia literal y quedan marcadas como seleccionables desde el editor: `featured-product`, `slideshow`, `image-with-text`, `rich-text`, `collapsible-content`.

### Duración de los gates medida en esta sesión (Node 22, árbol descargado de la API de GitHub)

| Gate | Resultado | Duración |
|---|---|---:|
| `inventory:ds --self-test` | PASS | ~0.11 s |
| `inventory:ds` (grafo completo) | JSON válido, 470 archivos | ~0.29 s |
| `check:theme-schemas` | ok | ~0.24 s |
| `test:templates:ci` | OK 42/42 | ~0.11 s |
| `check:no-legacy` | ok | ~0.20 s |
| `check:branch-flow --self-test` | ok | ~0.10 s |
| `check:plt`, `check:theme-css`, `check:tailwind-arbitrary`, `check:theme-check`, `test:harness` | no ejecutables en este entorno (requieren `npm ci`: DS privado, tailwind, @shopify/cli, liquidjs) | en CI del PR |

WO-001 sigue parcial: falta la clasificación semántica completa, la revisión manual de dinámicos/app blocks y la evidencia de Preview antes de marcar `inventory_complete: true`.

## Inventario recalculado sobre HEAD — ciclo C00 (2026-12-11)

- **Base**: `dev-ai` @ `8fbbcd88da049f673b724e23e0e842a10d1411f8` (HEAD en el momento de la ejecución).
- **Grafo** (`npm run --silent inventory:ds`, JSON válido): 444 archivos en los raíces del escáner (assets 164, blocks 36, config 2, layout 2, sections 65, snippets 126, styles 3, templates 46); 715 aristas; 323 candidatos alcanzables; 0 referencias sin resolver; 133 dinámicas.
- **Comparativa con el inventario anterior** (2026-12-05, `b16d66d`): archivos 470 → 444; aristas 742 → 715.
- **Alcanzables por tipo**: 169 liquid (señales: 88 solo DS, 14 ambos, 4 solo Dawn, 63 sin señal) y 43 CSS (42 assets + `styles/global.css`).
- **Mayores consumidores**: `blocks/breadcrumb.liquid` (29), `sections/custom_section.liquid` (29), `snippets/_plt-surface.liquid` (26), `assets/plt-web-components.bundle.js` (15), `sections/collection-list.liquid` (12), `sections/featured-collection.liquid` (12), `assets/icon-error.svg` (10), `snippets/pagination.liquid` (10).
- **Secciones sin referencia literal** (15): aa-email-signup, aa-newsletter, blog-mansory, collapsible-content, custom-liquid, featured-product, image-with-text, multirow, pickup-availability, plt-predictive-search-results, predictive-search, quick-order-list, rich-text, slideshow, video.
- **Fichas del registro actualizadas**: product-card, location-map, product-detail-price, main-password-header, main-password-footer, section-wrapper (consumidores recalculados desde el grafo, sin auto-referencias).
- **Duración de los gates locales** (Node 22.23.5): `inventory-ds --self-test` ~0.12 s; `inventory-ds` ~0.26 s; `check:theme-schemas` ~0.37 s; `test:templates-ci` ~0.13 s (42/42 ok); `check-no-legacy` ~0.25 s; `check-branch-flow --self-test` ~0.11 s. Los gates que requieren `npm ci` (`check:plt`, `check:theme-css`, `check-tailwind-arbitrary`, `check:theme-check`, `test:harness`) quedan para CI del PR.
