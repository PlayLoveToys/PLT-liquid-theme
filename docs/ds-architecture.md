# Arquitectura de presentación

| Repositorio / sistema | Responsabilidad |
|---|---|
| PLT-design-system | Fuente de verdad visual: componentes, color, tipografía, geometría, estados y variantes |
| PLT-liquid-theme | Adaptador Shopify: Liquid, composición, renderizado y datos |
| Shopify | Datos comerciales y configuración de contenido |

Dawn es una dependencia transitoria. Si falta una variante, componente o token, se implementa en
PLT-design-system y se integra aquí.

## Excepciones temporales

- Los colores de superficie y texto siguen el esquema de Shopify (falta variante oscura en el DS).
- Adaptador de enlaces del header en `styles/global.css` (hasta WP-DS-03).
- `multicolumn` usa `SliderComponent` de Dawn con `swipe_on_mobile` (el DS no tiene carrusel solo móvil).

Los selectores de fuente del editor de Shopify ya no tienen efecto en `layout/theme.liquid`.

## Criterios para dar un componente por migrado

1. Usa componentes, primitivas o tokens del DS.
2. No redefine colores, fuentes, bordes ni sombras.
3. No depende de CSS visual de Dawn.
4. Conserva la funcionalidad de Shopify y la configuración de contenido del editor.
5. Tiene pruebas de render y responsive, y evidencia en Shopify Preview.
6. Está añadido a `GUARDED_FILES` en `scripts/check-no-legacy.mjs`.

## Plan operativo y seguimiento

El [plan de implementación](ds-implementation-plan.md) define WP-01..11, dependencias, criterios de aceptación y promoción. El [registro inicial](ds-migration-registry.json) rastrea los componentes; WO-001 completará el inventario antes de medir cobertura. Los ajustes del editor deben seleccionar variantes DS oficiales; cualquier excepción visual es temporal y debe tener un WP de retirada. Las excepciones anteriores no autorizan nuevas redefiniciones locales. Los tokens merchant de botones y ancho de página también se auditarán en WP-01. El plan de port anterior se conserva como historial.
