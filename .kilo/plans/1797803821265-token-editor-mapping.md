# Plan: las 4 decisiones de tokens de Alejandro → mapeo al editor (Fase 1 token map)

**Decisiones aprobadas (Alejandro, 2026-12-20), según `docs/fase1-settings-token-map.md` §"Pendiente de aprobación":**

1. `--plt-font-accent` se mapea al `font_picker` del editor.
2. `--plt-border-width` / `--plt-shadow-offset` toman el valor del DS como default, pero editables desde el editor.
3. Colores semánticos (`info`/`success`/`warning`/`error` + `-content`): default = valor del DS, mapeados a `color_picker` en el editor.
4. `card_corner_radius` se mapea también a los contenedores `collection_card_*` / `blog_card_*`, no solo a la product card.

**Fuera de alcance:** U13 (sigue bloqueado, no se decidió aquí); DS#20–24 upstream; cualquier cambio en el bundle DS (el pin queda `8f283f0…`); no se toca ningún id existente de `settings_schema.json` (restricción dura del port). Todo el trabajo es del lado del tema: settings nuevos + emisión de tokens en `:root`.

## Estado actual (verificado en dev-ai@7735d2f)

- `config/settings_schema.json` ya tiene `plt_font_display` (default `fjalla_one_n4`) y `plt_font_accent` (default `space_grotesk_n5`) como `font_picker` con labels en texto plano (precedente: no requiere tocar `locales/`); `config/settings_data.json` guarda esos valores. `snippets/_theme-brand-fonts.liquid` ya carga los `@font-face` de ambos — **pero ningún archivo emite los CSS vars** `--plt-font-display` / `--plt-font-accent`, así que cambiar el picker hoy no cambia el token (apunta al default del DS).
- El pin DS define: `--plt-font-accent: "Space Grotesk", Arial, sans-serif`, `--plt-border-width: 1px`, `--plt-shadow-offset/hover-offset: 0px`, `--plt-radius-box: 0.75rem`, y semánticos `--plt-color-info: #0c7489` (`-content: #ffffff`), `success: #48c78e` (`#12281f`), `warning: #ffb70f` (`#2e2b35`), `error: #ff5a78` (`#2e2b35`). El bundle consume `--plt-border-width` (34 usos) y los semánticos (`d-alert-*` etc.).
- Las emisiones globales viven en `snippets/_plt-ds-token-vars.liquid` (scope `global`), renderizado en `:root` por `layout/theme.liquid:189` y `layout/password.liquid:187`. Hoy emite solo `--plt-page-width` y los `--plt-merchant-buttons-*` (telemetría).
- `scripts/check-no-legacy.mjs:187-188` **prohíbe** emitir esos tokens desde el snippet: `/--plt-(?:color-(?:primary|secondary|accent|info|success|warning|error)|font-|radius-|border-|shadow-)|scope == 'color_scheme'/`. Esta guarda es la que hay que relajar (ver §4).
- `layout/theme.liquid` emite las vars Dawn de cards: `--product-card-corner-radius` (`card_corner_radius`=8 → 0.8rem), `--collection-card-corner-radius` (=8), `--blog-card-corner-radius` (=6). Los consumidores DS (`d-card`) leen `--plt-radius-box` (0.75rem fijo del DS) — de ahí el desfase.
- Harness: `tools/snippet-harness/cases/wp10-body-surface.mjs` renderiza `layout/theme.liquid` real con `settings()` construido desde `config/settings_data.json` + objetos `{family}` para los pickers (líneas 55-74) → los settings nuevos se recogen solos; permite afirmar los `:root` computados.

## Tareas (una rama, un PR)

Rama `agent/ops-token-editor-map` desde `origin/dev-ai`, PR a `dev-ai`, gates verdes en el SHA exacto, merge con `--merge`.

1. **`config/settings_schema.json`** — añadir (labels en texto plano, como `plt_font_display`):
   - Grupo Colors: 8 `color` settings `plt_color_info`, `plt_color_info_content`, `plt_color_success`, `plt_color_success_content`, `plt_color_warning`, `plt_color_warning_content`, `plt_color_error`, `plt_color_error_content` con defaults exactos del pin (lista arriba).
   - Grupo Buttons (o un grupo PLT nuevo si encaja mejor): `plt_border_width` (range 0–4, step 0.5, default 1), `plt_shadow_offset`, `plt_shadow_hover_offset`, `plt_shadow_active_offset` (range 0–8, default 0).
   - No se añaden pickers de fuente: ya existen `plt_font_accent` / `plt_font_display`.
2. **`config/settings_data.json`** — defaults de los 12 settings nuevos en `current` (presets heredan del schema; ajustar si `check:theme-schemas` lo exige).
3. **`snippets/_plt-ds-token-vars.liquid`** (scope global) — emitir:
   - `--plt-font-accent: "{{ settings.plt_font_accent.family }}", Arial, sans-serif;` y `--plt-font-display: "{{ settings.plt_font_display.family }}", "Arial Narrow", sans-serif;` (mismo mecanismo; la decisión nombra accent, display va con el mismo picker ya existente).
   - `--plt-border-width: {{ settings.plt_border_width }}px;` y los tres `--plt-shadow-*-offset: …px;`.
   - Los 8 `--plt-color-<semantic>(-content): {{ settings.plt_color_* }};`.
   - `--plt-radius-box: {{ settings.card_corner_radius | divided_by: 10.0 }}rem;` (decisión 4: product, collection y blog cards DS pasan a compartir el radio del setting; `collection_card_corner_radius` / `blog_card_corner_radius` se quedan sólo para las vars Dawn legacy).
4. **`scripts/check-no-legacy.mjs:187-188`** — reemplazar la guarda del snippet por una allowlist: seguir prohibiendo `--plt-color-(primary|secondary|accent)`, `--plt-font-body` y `scope == 'color_scheme'`, permitir exactamente el set aprobado (semánticos + contents, font-display/font-accent, radius-box, border-width, shadow-*-offset). Ej.: `/--plt-color-(?:primary|secondary|accent)\b|--plt-font-body\b|scope == 'color_scheme'/` plus a negative check de que cualquier otro `--plt-…` nuevo en el snippet falla (patrón allowlist con negative lookahead).
5. **Harness** — ampliar `wp10-body-surface.mjs`: probes en `:root` computados (`getComputedStyle(documentElement)`) que validen `--plt-color-info === '#0c7489'`, `--plt-border-width === '1px'`, `--plt-radius-box === '0.8rem'`, `--plt-font-accent` contiene `Space Grotesk`, y que un valor pisado en el fixture (p. ej. `plt_color_info: '#123456'`) llega al `:root`. El fixture `settings()` ya lee `settings_data.json`.
6. **Docs en el mismo PR**: `docs/fase1-settings-token-map.md` (marcar las 4 decisiones como aprobadas 2026-12-20 con el mapeo final y actualizar las tablas), `docs/ds-migration-registry.json` (nota en `notes`), `.kilo/plans/1797693469449-ds-pendientes-investigacion.md` (rev.16: 4 decisiones resueltas, queda U13 + DS#20–24 + WP-10 cola).

## Validación

`npm run check:theme-schemas`, `test:templates:ci`, `check:liquid-errors`, `check:no-legacy`, `check:plt`, `test:harness` (esperado 107/107 con el caso ampliado), `check:theme-check` baseline sin errores nuevos; CI `gates` + `branch-flow` verdes. **No se verifica Preview (C01).**

## Riesgos / notas

- Cambio visual aceptado por la decisión 4: `--plt-radius-box` pasa de `0.75rem` (DS) a `0.8rem` (`card_corner_radius`=8) en todas las `d-card`.
- Defaults de semánticos y border/shadow = valores vivos del pin (1px, 0px, hex de arriba): por defecto **no hay cambio visual** salvo el radio.
- Asunción (marcar si difiere): la decisión 2 se implementa con sliders `plt_*` dedicados (default = valor DS) en vez de reutilizar `buttons_border_thickness` / `buttons_shadow_*`, para no acoplar el borde DS al de botones Dawn; los `--plt-merchant-buttons-*` de telemetría no cambian.
- `step: 0.5` en el range de `plt_border_width`: si Shopify lo rechaza, usar step 1 con default 1.
- U13 no entra en este PR.
