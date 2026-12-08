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
| EX-2 | `assets/plt-header-nav-compat.css` (tipografía y ancho del drawer móvil) | `header-drawer` sigue en `component-menu-drawer.css` (la barra se migró en C20, C21 y C22a) | C22c (WP-04) | El asset sin consumidores y borrado (R-n) | Abierta; el adaptador de `styles/global.css` se retiró en C20 |
| EX-3 | `multicolumn` con `SliderComponent` de Dawn (`swipe_on_mobile`) y `plt-carousel-compat.css` cargado | El DS no tiene carrusel solo móvil ni 5 tamaños de encabezado | U1 → P1 → C44 (WP-06), sobre `ds-carousel` | `multicolumn*` sin `<slider-component`; `plt-carousel-compat.css` sin consumidores | Abierta: `multicolumn` (C44a, 2026-12-07) y `multicolumn-2x2` (C44b, 2026-12-08) cerrados; queda `plt-carousel-compat.css`, que usan los carruseles con navegación superpuesta |
| EX-4 | Escala raíz de Dawn: `html` usa el mayor valor entre `62.5%` y `62.5% × escala`. Mientras siga activa, `layout/theme.liquid` aplica mínimos a `--text-xs`, `--text-sm`, `--text-base` y `--text-lg` (12, 14, 16 y 18 px) y a los tokens `--plt-text-body`, `--plt-text-subtitle`, `--plt-text-title`, `--plt-text-heading` y `--plt-text-display` (16, 18, 22, 20 y 36 px). Los valores fluidos del DS se aplican cuando superan esos mínimos. U5 aporta mínimos adicionales desde el DS. | Subir la raíz al 100 % agranda el CSS Dawn en `rem` aún cargado. | Pasar la raíz al 100 % y retirar los mínimos de compatibilidad del tema y de U5 al cerrar WP-10. | `html` sin `62.5%`, cero CSS Dawn en `rem`, bloque `shortcut:` de tipografía del tema y `shortcut:` de U5 retirados. | Abierta (decisión 2026-12-06) |

Los selectores de fuente del editor de Shopify ya no tienen efecto en `layout/theme.liquid`.

## Estándares

- **Fondo de las imágenes** (Alejandro, 2026-12-07): blanco por defecto en todo el tema. Toda media se pinta sobre el token `--plt-media-background` del DS (`#ffffff` por defecto; el tema `playlovetoys` no lo cambia), también en las partes que siguen en Dawn (`.media` y `.global-media-settings` de `assets/base.css`). Un componente nuevo no fija otro fondo para su media.

## Criterios para dar un componente por migrado

1. Usa componentes, primitivas o tokens del DS.
2. No redefine colores, fuentes, bordes ni sombras.
3. No depende de CSS visual de Dawn.
4. Conserva la funcionalidad de Shopify y la configuración de contenido del editor.
5. Tiene pruebas de render y responsive, y evidencia en Shopify Preview.
6. Está añadido a `GUARDED_FILES` en `scripts/check-no-legacy.mjs`.

## Plan operativo y seguimiento

El [plan de implementación](ds-implementation-plan.md) define WP-01..11, dependencias, criterios de aceptación y promoción. El [registro inicial](ds-migration-registry.json) rastrea los componentes; WO-001 completará el inventario antes de medir cobertura. Los ajustes del editor deben seleccionar variantes DS oficiales; cualquier excepción visual es temporal y debe tener un WP de retirada. Las excepciones anteriores no autorizan nuevas redefiniciones locales. Los tokens merchant de botones y ancho de página también se auditarán en WP-01. El plan de port anterior se conserva como historial.
