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
