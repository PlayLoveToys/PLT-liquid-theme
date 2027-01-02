# WP-02 — Validación de la revisión candidata del DS

## Baseline y candidato

- Tema: `ebe2fb95f6485ea741cc9e8055aba2ea89ab4542`, PR #72 integrado.
- Pin instalado: `bad829054968f929a23ca0efad3517810a734af6`.
- Candidato: `22ddc7502f3eae1a15c8e69eb49ab79afb6318d6` de PlayLoveToys/PLT-design-system, identificado en la planificación (7 commits de diferencia). Se valida exactamente este SHA, no una rama flotante.

El candidato aporta adapters Liquid sincronizables para navbar, megamenu, galería, búsqueda predictiva, quick view, línea de carrito, tarjetas y contenido. Su presencia no implica paridad de integración ni aceptación visual.

## Prueba aislada

El job opcional `ds-candidate` de CI solo se ejecuta en pull requests con head branch `feature/wp-02-candidate-validation`. Usa permisos de lectura, no realiza commits ni push y no publica el storefront. Trabaja sobre el checkout del PR:

1. Actualizar el pin a SHA completo y el lockfile mediante npm install --package-lock-only.
2. Instalar con npm ci, sincronizar los adapters, construir CSS.
3. Ejecutar check:plt, check:theme-css, schema, Tailwind, no-legacy, templates, Theme Check y harness. No modificar baselines.
4. Guardar parche binario de los cambios generados (incluidos archivos nuevos), resultado de gates y SHA del candidato como artefacto. Si un gate falla, no promover el candidato; revisar los fallos en los logs.

La CI ordinaria verifica el pin actual por separado. La ejecución candidata no cambia la versión efectiva del storefront; incorporar el parche únicamente después de revisar el resultado y verificar el diff en un PR de integración. No copiar manualmente CSS o adapters generados ni alterar el lockfile a ciegas.

## Siguiente paso

Revisar el artefacto y gates del candidato; si son conformes, incorporar pin, lockfile, snippets/bundle y CSS compilado de forma atómica. Si aparece incompatibilidad, corregir upstream o el adaptador en PR acotado. Añadir pruebas de humo y Preview antes de declarar WP-02 completado. Retirar la condición temporal del job cuando finalice la evaluación o convertirla en un mecanismo reutilizable aprobado.

WO-001 continúa en paralelo (clasificación y referencias dinámicas). No hay cambios de pin en este incremento, ni promoción a stage/main.


## Primera ejecución: candidato bloqueado

Run [47177241838](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47177241838), job [ds-candidate](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47177241838/job/144506358469): FAIL. Gates ordinarios con el pin instalado y branch-flow: PASS.

El candidato sincroniza 28 artefactos. CSS, schemas, Tailwind, no-legacy y 42/42 templates: PASS. Shopify CLI 3.91.0 reporta 23 errores y 367 warnings frente a los límites 6/362. Harness candidato no ejecutado por el fallo anterior. El parche candidato contiene 18 snippets nuevos, cambios de bundle, CSS, lockfile y pin; no debe integrarse.

El wrapper de Theme Check descartaba las incidencias individuales. Se amplía su diagnóstico sin modificar el baseline: registrar JSON completo del pin instalado y candidato como artefactos y mostrar incidencias por archivo al superar el límite. El harness candidato se ejecuta independientemente del resultado de Theme Check si los contratos previos pasan; cualquier fallo sigue bloqueando el job. Comparar ambos JSON por archivo, regla, severidad y mensaje (sin confundir diferencias de línea con nuevos defectos). Las correcciones de adapters sincronizados corresponden a PLT-design-system, no a copias locales. Si la causa es una incompatibilidad de herramienta, documentarla y validar una solución reproducible sin relajar la exigencia. No aprobar el candidato hasta que los gates estén verdes.


## Segunda ejecución y corrección upstream

Run [47180742952](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47180742952): pin actual 5 errores / 352 warnings, candidato 23 / 367. El harness candidato pasó 41/41. Diferencia: 18 errores y 15 warnings nuevos. Las incidencias nuevas de error corresponden a ImgWidthAndHeight (11) y ValidDocParamTypes (7). El baseline no se modifica.

La corrección pertenece a [PLT-design-system PR #27](https://github.com/PlayLoveToys/PLT-design-system/pull/27). Se ajustan los cinco renderers estáticos y se regeneran sus adapters, los adaptadores de carrito/nav/galería y los tipos LiquidDoc; se explicitan las dimensiones reales cuando las proporciona el mapper, con fallback de caja del DS. Las excepciones acotadas al lightbox sin src y a URL de bundle explícita requieren revisión; no se desactivan reglas globales. Los scripts default utilizan asset_url directamente. Las nuevas pruebas upstream y Theme Check deben confirmar el resultado.

Candidato de diagnóstico: `5a9018f97494374fd3fe64602401e66efd03d983`, commit de la rama del PR #27, **no** es todavía una versión upstream aprobada. CI evalúa exclusivamente ese SHA en aislamiento. No incorporar el pin efectivo ni fusionar este PR hasta que DS #27 esté aprobado y se compruebe el SHA definitivo. Si el candidato falla, conservar el baseline y revisar diagnósticos; no ignorar el resultado.


## Candidato aprobado y adopción efectiva

PR DS #27 fusionado en main: `5e710b67df8e806e497698f01527d76eeaa1d312`. Comparación con `5a9018f97494374fd3fe64602401e66efd03d983`: cero diferencias de archivos. PR theme #73 fusionado en dev-ai `48ba138166264916d4c1c194ebeb83d48d173a54`. CI candidato [47182223623](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47182223623) PASS: 28 artefactos, 42/42 templates, Theme Check 5 errores / 362 warnings (límite 6/362), harness 41/41. CI post-merge theme [47183177162](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47183177162) PASS. El pin efectivo en dev-ai sigue siendo bad8290.

La rama feature/wp-02-adopt-ds usa temporalmente un workflow de adopción limitado a PRs de esa misma rama y repositorio. El job read-only genera el pin definitivo, lockfile, sincronización y CSS, ejecuta gates; un job separado con permiso contents:write puede aplicar el parche validado y publicar únicamente los archivos generados permitidos en esa rama (sin force). No modifica dev-ai, stage o main. La herramienta se retira después de confirmar el commit generado; se requiere nueva ejecución ordinaria sobre ese commit (los pushes del token de Actions no siempre generan nuevos workflows). Mantener el PR en draft hasta que se verifique el cambio real. Preview sigue pendiente antes de cerrar WP-02.

Se retira el job temporal de validación del candidato #73; se conserva el reporte detallado de Theme Check.

## Adopción integrada — PR #74

El [PR #74](https://github.com/PlayLoveToys/PLT-liquid-theme/pull/74) se fusionó en dev-ai `ede1a5bc8a64a47feeb9a6c1e9d258d9384bb16e`. Se verificó package.json y el resolved de package-lock.json: ambos fijan `5e710b67df8e806e497698f01527d76eeaa1d312`. El [CI del commit definitivo](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47184020848) pasó todos los gates. El [CI post-merge](https://github.com/PlayLoveToys/PLT-liquid-theme/actions/runs/47184361452) estaba en ejecución al verificar.

Se retira el workflow temporal wp-02-adopt.yml y su permiso contents:write. Se conserva el CI ordinario y sus informes. WP-02: adopción técnica integrada, pendiente QA de humo en Shopify Preview con revisión verificable, mercados y dispositivos. No declarar componentes migrados por mera disponibilidad de adapters. El siguiente frente es WP-03 PDP y, en paralelo, WP-01/WO-001. No promover a stage/main sin aprobación.
