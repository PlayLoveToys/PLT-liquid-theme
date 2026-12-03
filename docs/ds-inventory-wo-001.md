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
