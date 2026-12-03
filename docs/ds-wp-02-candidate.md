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
