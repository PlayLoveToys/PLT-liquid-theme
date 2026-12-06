# Arquitectura de presentación

| Repositorio / sistema | Responsabilidad |
|---|---|
| PLT-design-system | Fuente de verdad visual: componentes, color, tipografía, geometría, estados y variantes |
| PLT-liquid-theme | Adaptador Shopify: Liquid, composición, renderizado y datos |
| Shopify | Datos comerciales y configuración de contenido |

Dawn es una dependencia transitoria. Si falta una variante, componente o token, se implementa en
PLT-design-system y se integra aquí.

## Excepciones temporales

Estado al 2026-12-06 (pin DS `920198b`). Responsable funcional de todas: Alejandro (decide variantes y recortes de schema); cada ciclo ejecuta su retirada.

| ID | Excepción | Motivo | Retirada | Prueba de cierre | Estado |
| --- | --- | --- | --- | --- | --- |
| EX-1 | Superficie y texto siguen el color scheme de Shopify (`snippets/_plt-ds-token-vars.liquid`, `scope: 'color_scheme'`) | El DS no tiene superficies de sección (header y footer ya usan `plt-gradient-surface`, #110) | U2 → P2 → C80a..n (WP-01, por familia de secciones) | `git grep 'color-{{'` sin resultados; rama `color_scheme` y bucle de `layout/theme.liquid` borrados | Abierta |
| EX-2 | `assets/plt-header-nav-compat.css` (disparadores del menú y flecha del megamenú) | header-search y `header__menu-item` siguen en Dawn | C21, C22 (WP-04) | El asset sin consumidores y borrado (R-n) | Abierta; el adaptador de `styles/global.css` se retiró en C20 |
| EX-3 | `multicolumn` con `SliderComponent` de Dawn (`swipe_on_mobile`) y `plt-carousel-compat.css` cargado | El DS no tiene carrusel solo móvil ni 5 tamaños de encabezado | U1 → P1 → C44 (WP-06), sobre `ds-carousel` | `multicolumn*` sin `<slider-component`; `plt-carousel-compat.css` sin consumidores | Abierta |
| EX-4 | Escala raíz de Dawn: `html { font-size: 62.5% × escala }` (`layout/theme.liquid`), 8,8 px en móvil y 12,1 px en escritorio, así que el DS en `rem` se pinta al 55–75 % | Subir la raíz al 100 % agranda 1,6× todo el CSS Dawn en `rem` aún cargado | Mínimos en px en el DS (U5) mientras dure; raíz al 100 % al cerrar WP-10 | `html` sin `62.5%`, cero CSS Dawn en `rem` y los `shortcut:` de U5 retirados | Abierta (decisión 2026-12-06) |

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
