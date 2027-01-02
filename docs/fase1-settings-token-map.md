# Fase 1: mapeo `settings_schema` → tokens `--plt-*`

**Rama:** `cursor/fase1-preflight-tokens-a5e3` → base **`dev-ai`**  
**Implementación:** `snippets/_plt-ds-token-vars.liquid` (invocado desde `layout/theme.liquid` y `layout/password.liquid` con scope `global`).  
**Ids de `config/settings_schema.json`:** ningún id existente cambió (restricción dura del port). 2026-12-20 se añadieron 12 ids nuevos `plt_*` (8 `color` en el grupo Colors + 4 `range` junto a Buttons) según las 4 decisiones aprobadas de Alejandro; defaults = valores vivos del pin del DS.

Los tokens se emiten en ámbito **global en `:root`** (C80kc retiró el ámbito por esquema, EX-1). Las emisiones nuevas del editor van con `!important` porque el bundle del DS declara los mismos tokens en un `:root` unlayered que se carga tras el `<style>` inline del layout.

## Colores por `color_schemes` (editable por el merchant)

| Token `--plt-*` | Setting del esquema (`definition.id`) | Notas |
| --- | --- | --- |
| `--plt-color-base-100` | `background` | Color sólido de fondo del esquema. |
| `--plt-color-base-200` | *(derivado)* | `background` aclarado ~4 % (Liquid `color_lighten`). |
| `--plt-color-base-300` | *(derivado)* | `background` oscurecido ~6 % (`color_darken`). |
| `--plt-color-base-content` | `text` | Texto principal. |
| `--plt-color-primary` | `button` | Fondo del botón primario Dawn → primario DS. |
| `--plt-color-primary-content` | `button_label` | Texto sobre primario. |
| `--plt-color-secondary` | `secondary_button_label` | En PLT suele ser rosa marca (`#F4436C`). |
| `--plt-color-secondary-content` | `button_label` | Mismo contraste que botón primario. |
| `--plt-color-accent` | `shadow` | **Convención PLT:** el campo Dawn `shadow` guarda el acento teal (`#0C7489`), no el color de sombra CSS. |
| `--plt-color-accent-content` | `button_label` | |
| `--plt-color-neutral` | `text` | |
| `--plt-color-neutral-content` | `background` | |
| `--plt-border-color` | `text` | |
| `--plt-shadow-color` | `text` | |
| `--plt-color-info` … `--plt-color-error-content` (8 tokens) | `plt_color_info`, `plt_color_info_content`, `plt_color_success`, `plt_color_success_content`, `plt_color_warning`, `plt_color_warning_content`, `plt_color_error`, `plt_color_error_content` | **Aprobado 2026-12-20 (decisión 3):** `color_picker` en el grupo Colors; defaults = hex del pin (`#0c7489`/`#ffffff`, `#48c78e`/`#12281f`, `#ffb70f`/`#2e2b35`, `#ff5a78`/`#2e2b35`). Emitidos en `:root` global (el snippet no emite por esquema). |

`background_gradient` sigue usándose solo en variables Dawn (`--gradient-background`); el DS aún no consume gradientes de esquema en Fase 1.

## Tipografía (`settings_schema.typography`)

| Token | Setting `id` | Editable |
| --- | --- | --- |
| `--plt-font-display` | `plt_font_display` | Sí (font_picker existente, default `fjalla_one_n4`) — **aprobado 2026-12-20 (decisión 1, ver asunción abajo)** |
| `--plt-font-body` | — | No: fijo del DS (`Atkinson Hyperlegible`, cargado desde `assets/`); la guarda de `check-no-legacy` prohíbe emitirlo desde el snippet. |
| `--plt-font-accent` | `plt_font_accent` | Sí (font_picker existente, default `space_grotesk_n5`) — **aprobado 2026-12-20 (decisión 1)** |

Las fuentes se emiten como `--plt-font-*: "{{ settings.plt_font_*.family }}", <fallback>, sans-serif` con `!important`; los `@font-face` ya los carga `snippets/_theme-brand-fonts.liquid`.

`heading_scale`, `body_scale`, `font_scale_*` siguen alimentando solo variables Dawn (`--font-*-scale`); el escalado fluido `--plt-text-*` del DS permanece del pin hasta Fase 2+.

## Botones, inputs, cards (global)

| Token | Setting `id` | Editable | Notas |
| --- | --- | --- | --- |
| `--plt-radius-field` | — | No (fijo del DS) | La guarda prohíbe emitirlo desde el snippet. |
| `--plt-radius-selector` | — | No (fijo del DS) | Igual. |
| `--plt-radius-box` | `card_corner_radius` | Sí | `÷ 10` → rem (misma fórmula que Dawn `--product-card-corner-radius`). **Aprobado 2026-12-20 (decisión 4):** también fija el radio de los contenedores DS `collection_card_*` / `blog_card_*` (todos los `d-card` leen `--plt-radius-box`); `collection_card_corner_radius` / `blog_card_corner_radius` quedan solo para las vars Dawn legacy. Default `card_corner_radius`=8 → `0.8rem` (antes `0.75rem` del pin: cambio visual aceptado). |
| `--plt-page-width` | `page_width` | Sí | `÷ 10` → rem (sin `!important`: el bundle del DS declara su propio `--plt-page-width` tras el style inline y sigue ganando; comportamiento preexistente). |
| `--plt-border-width` | `plt_border_width` (range 0–4, step 0.5, default 1) | Sí — **aprobado 2026-12-20 (decisión 2)** | Slider `plt_*` dedicado (default = valor del pin, 1px), no `buttons_border_thickness`, para no acoplar el borde DS al de botones Dawn. |
| `--plt-section-border-width` | — | No (fijo del DS) | Sin setting equivalente en schema. |
| `--plt-shadow-offset` | `plt_shadow_offset` (range 0–8, default 0) | Sí — **aprobado 2026-12-20 (decisión 2)** | Default = valor del pin (0px). Dawn usa sombras blur (`buttons_shadow_*`); DS usa offset duro. |
| `--plt-shadow-hover-offset` | `plt_shadow_hover_offset` (range 0–8, default 0) | Sí — decisión 2 | |
| `--plt-shadow-active-offset` | `plt_shadow_active_offset` (range 0–8, default 0) | Sí — decisión 2 | |
| `--plt-merchant-buttons-border-px` | `buttons_border_thickness` + `buttons_border_opacity` | Sí (telemetría) | No sustituye `--plt-border-width`; documenta valor Dawn para migraciones. |
| `--plt-merchant-buttons-radius-px` | `buttons_radius` | Sí (telemetría) | |
| `--plt-merchant-buttons-shadow-y` | `buttons_shadow_vertical_offset` | Sí (si `buttons_shadow_opacity` > 0) | |

Settings de cards (`card_*`, `collection_card_*`, `blog_card_*`), media, popup, drawer, badges, etc. **siguen solo en variables Dawn** (`--product-card-*`, …); los consumidores `d-*` / WC leen `--plt-*` global.

## Desvíos conocidos DS ↔ Liquid merchant

| Eje | DS (pin) | Theme editor (PLT) | Decisión (2026-12-20) |
| --- | --- | --- | --- |
| Borde | `1px` (`--plt-border-width`) | `plt_border_width` (default 1) | **Decisión 2 aprobada:** slider `plt_*` con default = valor del pin; `buttons_border_thickness` queda solo en `--plt-merchant-buttons-border-px` (telemetría) y vars Dawn. |
| Sombra | offset `0px` / hover `0px` / active `0px` | `plt_shadow_*_offset` (default 0) | **Decisión 2 aprobada:** sliders `plt_*`; sombra Dawn (blur) intacta para legacy. |
| Semánticos | `#0c7489`/`#48c78e`/`#ffb70f`/`#ff5a78` + contents | 8 `plt_color_*` color_picker | **Decisión 3 aprobada:** defaults = hex del pin; por defecto no hay cambio visual. |
| Radio de cards | `--plt-radius-box: 0.75rem` | `card_corner_radius` = 8 | **Decisión 4 aprobada:** `--plt-radius-box: 0.8rem` en todos los `d-card` (cambio visual aceptado). |
| Fuentes | `--plt-font-display/accent` del pin | `plt_font_display` / `plt_font_accent` | **Decisión 1 aprobada:** pickers existentes; el snippet emite ahora las vars CSS (antes sólo cargaba `@font-face`). |
| Acento / secondary | tokens dedicados | `shadow` + `secondary_button_label` en esquemas | Mapeo explícito arriba (sin cambios). |

## Aprobadas (Alejandro, 2026-12-20) — implementadas en `agent/ops-token-editor-map`

1. `--plt-font-accent` → `font_picker` `plt_font_accent`. **Asunción:** `--plt-font-display` se emite con el mismo mecanismo desde `plt_font_display` (picker ya existente). ✅
2. `--plt-border-width` / `--plt-shadow-{,hover-,active-}offset` → sliders `plt_*` dedicados (default = valor del DS), no reutilización de `buttons_border_thickness` / `buttons_shadow_*`. ✅
3. Colores semánticos + `-content` → 8 `color_picker` `plt_color_*` (defaults = hex del pin). ✅
4. `card_corner_radius` → también `collection_card_*` / `blog_card_*` DS vía `--plt-radius-box` (`0.8rem`); los settings Dawn de esas cards quedan solo para vars legacy. ✅

**Sigue pendiente:** U13 (bloqueado, no decidido en esta ronda).