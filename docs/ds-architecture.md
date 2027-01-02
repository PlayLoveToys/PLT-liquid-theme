---
id: plt-presentation-architecture
type: architecture-design
title: Arquitectura de presentación del tema PLT
status: draft
parent: plt-liquid-theme-goal
tags:
  - design-system
  - presentation
---

# Arquitectura de presentación

| Repositorio / sistema | Responsabilidad |
|---|---|
| PLT-design-system | Fuente de verdad visual: componentes, color, tipografía, geometría, estados y variantes |
| PLT-liquid-theme | Adaptador Shopify: Liquid, composición, renderizado y datos |
| Shopify | Datos comerciales y configuración de contenido |

Dawn es una dependencia transitoria. Si falta una variante, componente o token, se implementa en
PLT-design-system y se integra aquí.

## Excepciones temporales

Estado al 2026-12-11 (pin DS `f6a38ec`). Responsable funcional de las decisiones de variantes y recortes de schema: Alejandro.

| ID | Excepción | Motivo | Retirada | Prueba de cierre | Estado |
| --- | --- | --- | --- | --- | --- |
| EX-1 | Las secciones aún no migradas conservan superficie y texto del color scheme Shopify (`snippets/_plt-ds-token-vars.liquid`) | La migración de 34 familias se divide por E3 | U2 → P2 → C80a–k (por familia) | `git grep 'color-{{'` sin resultados; rama `color_scheme` y bucle de `layout/theme.liquid` borrados | Parcial: C80a (`multicolumn`), C80b (`contact-form`), C80c (`rich-text`, `collapsible-content`), C80d (`page`, `custom-liquid`), C80e (colección y productos), C80f (`featured-blog`, `video`, caja de `image-banner`), C80ga (`newsletter`, `aa-newsletter`, `aa-email-signup`), C80gb (página de contraseña), C80h (producto) y C80i (`_blocks` y `custom_section`) y C80j (header) migrados; C80ka (`body` en `muted`, `--color-*` en `:root`) hecho el 2026-12-12; C80kb hecho (PR #369). **C80kc hecho (2026-12-19): EX-1 CERRADA** — bucles de esquema y regla del body retirados de `layout/theme.liquid` y `layout/password.liquid`, `git grep 'color-{{'` = 0, 14 settings `color_scheme` sin consumidor borrados (6 globales + 8 en 7 archivos) con sus valores guardados (templates, `sections/header-group.json`, `sections/footer-group.json`, 12 valores en `config/settings_data.json`), rama `color_scheme` de `_plt-ds-token-vars.liquid` eliminada; `templates/gift_card.liquid` toma el badge del esquema de la propia página. Cambio visible aceptado (Alejandro, 2026-12-19): el texto del `body` hereda el gris del DS al 100 % (antes 75 % vía `rgba(var(--color-foreground), 0.75)`); el fondo no cambia. El harness `wp10-body-surface` lo afirma (vars en `:root` + color pintado del body) |
| EX-2 | `assets/plt-header-nav-compat.css` (tipografía y ancho del drawer móvil) | `header-drawer` seguía en `component-menu-drawer.css` (la barra se migró en C20, C21 y C22a) | C22c (WP-04) | El asset sin consumidores y borrado | Cerrada (C22c, 2026-12-11): el drawer es el cajón modal del Navbar DS; ambas hojas borradas. El adaptador de `styles/global.css` se retiró en C20 |
| EX-3 | `multicolumn` con `SliderComponent` de Dawn (`swipe_on_mobile`) y `plt-carousel-compat.css` cargado | El DS no tiene carrusel solo móvil ni 5 tamaños de encabezado | U1 → P1 → C44 (WP-06), sobre `ds-carousel` | `multicolumn*` sin `<slider-component`; `plt-carousel-compat.css` sin consumidores | Cerrada (R32, 2026-12-20): `multicolumn` (C44a, 2026-12-07) y `multicolumn-2x2` (C44b, 2026-12-08) cerrados; `plt-carousel-compat.css` retirada — sus reglas (nav superpuesta de `ds-carousel`, paridad `b-carousel`/`plt-carousel-track`) viven unlayered en `styles/global.css` → `assets/theme.css`, sin consumidores de la hoja; los únicos consumidores a nivel de selector eran `blocks/b-carousel.liquid` y `sections/collection-list.liquid`. Seguimiento opcional humano: U-cycle en el DS para incorporar `plt-carousel--overlay-nav` y retirar después estas reglas con el pin |
| EX-4 | Escala raíz de Dawn: `html` usa el mayor valor entre `62.5%` y `62.5% × escala`. Mientras siga activa, `layout/theme.liquid` aplica mínimos a `--text-xs`, `--text-sm`, `--text-base` y `--text-lg` (12, 14, 16 y 18 px) y a los tokens `--plt-text-body`, `--plt-text-subtitle`, `--plt-text-title`, `--plt-text-heading` y `--plt-text-display` (16, 18, 22, 20 y 36 px). Los valores fluidos del DS se aplican cuando superan esos mínimos. U5 aporta mínimos adicionales desde el DS. | Subir la raíz al 100 % agranda el CSS Dawn en `rem` aún cargado. | Pasar la raíz al 100 % y retirar los mínimos de compatibilidad del tema y de U5 al cerrar WP-10. | `html` sin `62.5%`, cero CSS Dawn en `rem`, bloque `shortcut:` de tipografía del tema y `shortcut:` de U5 retirados. | Abierta (decisión 2026-12-06) |

### Mapeo de `color_scheme` a superficies DS (decisión C80a, 2026-12-08)

`sections/multicolumn.liquid`, `sections/contact-form.liquid` (C80b), `sections/rich-text.liquid` y `sections/collapsible-content.liquid` (C80c, también su `container_color_scheme`), `sections/page.liquid` y `sections/custom-liquid.liquid` (C80d), `featured-collection`, `related-products`, `glossary-related-products` y `main-collection-banner` (C80e; sus tarjetas de producto van en `base`), `sections/featured-blog.liquid` y `sections/video.liquid` (C80f; en `sections/image-banner.liquid` la superficie va a la caja de texto), `sections/newsletter.liquid`, `sections/aa-newsletter.liquid` y `sections/aa-email-signup.liquid` (C80ga; la tarjeta de `newsletter` va en `base`), `sections/email-signup-banner.liquid` (la superficie va a la caja de texto), `sections/main-password-header.liquid` y `sections/main-password-footer.liquid` (C80gb; `layout/password.liquid` carga el DS) `snippets/section.liquid` (C80i: secciones `_blocks` y `custom_section`), `sections/main-product.liquid`, `sections/featured-product.liquid`, `snippets/quick-order-list.liquid` y el modal `bulk` de `snippets/card-product-quick-add.liquid` (C80h; el cajón de recogida en tienda recibe la superficie desde `buy-buttons`) aplican `data-plt-surface` mediante `snippets/_plt-surface.liquid`. La identidad del esquema determina su rol semántico; el comerciante puede seguir editando sus colores. El fallback de esquemas nuevos es `base`.

| Shopify `color_scheme` | Superficie DS | Uso semántico |
|---|---|---|
| `scheme-1`, `scheme-3`, `scheme-1e7e173b-b749-44af-a53f-9042e23e8bdb` | `muted` | Fondos neutros gris claro |
| `scheme-2`, `scheme-c7269ae3-b1ed-4d51-be73-28de21787971`, `scheme-eb90073b-7795-4229-b2f9-489412848175`, `scheme-72dbd1b9-59d4-47c2-b35f-de7ef472dd48` | `base` | Fondo claro / gradientes con tinta oscura |
| `scheme-4`, `scheme-5`, `scheme-017ef066-9f36-43bb-9764-26433e015017` | `inverse` | Fondos oscuros / gradiente con tinta clara |
| `scheme-ad2f8c43-2813-482e-bb3a-201fafbcf40d` | `accent` | Rosa de marca |
| `scheme-95e7720f-18c1-4aad-ba85-bed2b4548b6f` | `info` | Teal de marca |

El header no aplica `data-plt-surface` (C80j): la barra es `plt-gradient-surface` y sus paneles llevan `plt-surface-reset`, así que `color_scheme` y `menu_color_scheme` quedan sin efecto.

Los gradientes configurados por Shopify permanecen como `background-image: var(--gradient-background)`; la superficie DS controla el par semántico de color y el fondo sólido de respaldo.

Los selectores de fuente del editor de Shopify ya no tienen efecto en `layout/theme.liquid` ni en `layout/password.liquid`.

## Estándares

- **Fondo de las imágenes** (Alejandro, 2026-12-07): blanco por defecto en todo el tema. Toda media se pinta sobre el token `--plt-media-background` del DS (`#ffffff` por defecto; el tema `playlovetoys` no lo cambia), también en las partes que siguen en Dawn (`.media` y `.global-media-settings` de `assets/base.css`). Un componente nuevo no fija otro fondo para su media.

## Criterios para dar un componente por migrado

El registro usa históricamente `migrated` sin exigir Preview; esta denominación contradice el criterio 5 siguiente y está pendiente de reconciliación. No tratar ese estado como aceptación ni cambiarlo automáticamente. La evidencia de Preview debe asociarse a la revisión y al alcance probado.

1. Usa componentes, primitivas o tokens del DS.
2. No redefine colores, fuentes, bordes ni sombras.
3. No depende de CSS visual de Dawn.
4. Conserva la funcionalidad de Shopify y la configuración de contenido del editor.
5. Tiene pruebas de render y responsive, y evidencia en Shopify Preview.
6. Está añadido a `GUARDED_FILES` en `scripts/check-no-legacy.mjs`.

## Plan operativo y seguimiento

El [plan de implementación](ds-implementation-plan.md) define WP-01..11, dependencias, criterios de aceptación y promoción. El [registro inicial](ds-migration-registry.json) rastrea los componentes; WO-001 completará el inventario antes de medir cobertura. Los ajustes del editor deben seleccionar variantes DS oficiales; cualquier excepción visual es temporal y debe tener un WP de retirada. Las excepciones anteriores no autorizan nuevas redefiniciones locales. Los tokens merchant de botones y ancho de página también se auditarán en WP-01. El plan de port anterior se conserva como historial.
