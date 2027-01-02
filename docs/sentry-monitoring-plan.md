# Plan: monitoreo de errores del navegador con Sentry

**Fecha:** 2026-12-15 · **Base:** `dev-ai` en `5f4be80` · **Estado:** S1, S2, S3, S5 y S6 completados; S0, S4 y S7 no ejecutados.

Este documento es solo el plan. No cambia código del tema ni crea nada en Sentry. La implementación se reparte en los ciclos de §10, que un agente puede tomar uno por uno según `AGENTS.md` y el protocolo de [ds-agent-cycles-plan.md](ds-agent-cycles-plan.md) §3.

## 1. Objetivo

Saber cuándo falla el JavaScript del tema en el navegador de un cliente (carrito, búsqueda, vista rápida, variantes) antes de que lo reporte alguien, con la línea y el archivo del fallo, y sin ruido de apps de terceros ni de extensiones del navegador.

## 2. Punto de partida

| Dato | Valor (dev-ai@9f2fd18) |
| --- | --- |
| Archivos JS en `assets/` | 35, unas 5.750 líneas |
| Más grandes | `global.js`, `product-info.js`, `quick-order-list.js`, `plt-web-components.bundle.js`, `predictive-search.js`, `plt-cart-drawer-bridge.js`, `plt-carousel.js`, `plt-quick-view-bridge.js`, `plt-section-nav.js` |
| Liquid con `<script>` en línea | 51 archivos en `layout/`, `sections/`, `snippets/`, `blocks/`, `templates/` |
| Carga de scripts | `snippets/_global-scripts-defer.liquid` (antes de `content_for_header`) y el resto en `layout/theme.liquid`, casi todo con `defer` o `type="module"` |
| Scripts de terceros en el layout | Plausible y Rybbit (`snippets/_theme-plausible-script.liquid`), más lo que inyecta `content_for_header` (apps, píxeles, Shopify) |
| CSP | El tema no declara ninguna (`Content-Security-Policy` no aparece en ningún Liquid) |
| Tiendas | playlovetoys.ca (en-CA, fr-CA) y playlovetoys.com (en-US, es-US) |
| Temas | `dev-ai`, `stage` y `main` (publicado) conectados por la integración de GitHub |

La mayor parte es JS de Dawn; el código propio de PLT está en el cajón del carrito, la búsqueda predictiva, la vista rápida, el carrusel, la navegación por secciones y los web components del DS.

## 3. Qué detecta y qué no

| Lo detecta | No lo detecta |
| --- | --- |
| Excepciones no capturadas y promesas rechazadas sin `catch` en los scripts del tema | Errores de render de Liquid: ocurren en el servidor de Shopify y llegan como texto (`Liquid error: …`) dentro del HTML |
| Errores en `<script>` en línea de las secciones (el marco de pila apunta a la URL de la página) | Fallos de checkout (lo sirve Shopify, fuera del tema) |
| Errores que el código reporte a mano con `Sentry.captureException` | Errores de apps de terceros (se filtran a propósito, §6) |
| Contexto: navegador, sistema, URL, plantilla, idioma, rastro de clics previos (breadcrumbs) | Fallos de red del visitante o bloqueadores que impiden cargar Sentry (algunos bloquean `sentry.io`) |
| | Errores sin pila de origen cruzado (`Script error.`), que se ignoran |

Los errores de Liquid se cubren con Theme Check en CI y con un chequeo en vivo tras cada publicación (§8).

## 4. Proyecto en Sentry (paso humano)

- Organización: **aa-digital-business** (es donde Alejandro recibe las alertas hoy). El conector de Sentry de Claude está ligado a otra organización (`kv-zn`), así que crear el proyecto y leer sus errores desde un agente exige antes conectar el conector a `aa-digital-business`, o que Alejandro lo haga a mano.
- Un solo proyecto, plataforma *Browser JavaScript*, nombre propuesto `plt-liquid-theme`. Las dos tiendas y los tres temas se distinguen con etiquetas y entornos (§5), no con proyectos separados.
- Alertas: una regla para issue nuevo en `production` y otra para un pico de eventos (por ejemplo, más de 50 en una hora). Las define Alejandro en Sentry.

## 5. Configuración

### 5.1 Carga

Se usa el **Loader Script** de Sentry (`https://js.sentry-cdn.com/<clave-pública>.min.js`) con `window.sentryOnLoad` para la configuración. El tema no tiene paso de build para JS, así que el loader evita meter el SDK en `assets/` y mantenerlo a mano. El loader registra los errores desde que carga y baja el SDK completo después, sin bloquear el render.

Ubicación: un snippet nuevo `snippets/_theme-sentry.liquid`, renderizado en `layout/theme.liquid` justo después de `{{ content_for_header }}`. Así `window.Shopify.theme` ya existe cuando corre `sentryOnLoad`, y el loader sigue estando antes de todos los scripts `defer` del tema (que se ejecutan al terminar el parseo).

Si en §8 se ve que los bloqueadores impiden la carga en una parte relevante del tráfico, la alternativa es servir el bundle CDN fijado por versión desde `assets/`; queda fuera del primer corte.

### 5.2 DSN como ajuste del tema

Nada de clave fija en el código. Nueva sección en `config/settings_schema.json` (con sus claves en `locales/*.schema.json`):

| id | Tipo | Uso |
| --- | --- | --- |
| `sentry_enabled` | checkbox, por defecto `false` | Interruptor. Apagado, el snippet no pinta nada |
| `sentry_public_key` | text | La clave pública del loader (la parte final de la URL del loader, no la DSN entera) |
| `sentry_traces_sample_rate` | range 0–10 (en %), por defecto 0 | Tracing de rendimiento, apagado al principio (§7) |

La clave pública no es secreta (va en el HTML de todas formas), pero como ajuste cada tema (`dev-ai`, `stage`, `main`) puede tenerla activada o no sin tocar código. El valor vive en `config/settings_data.json` de cada tema; quien active el ajuste lo hace desde el editor de temas de la tienda, no en el repo.

### 5.3 Entorno, release y etiquetas

| Campo | Valor | Origen |
| --- | --- | --- |
| `environment` | `production` si `Shopify.theme.role === 'main'`; `preview` en cualquier otro tema; `editor` si `Shopify.designMode` | Runtime |
| `release` | `plt-liquid-theme@<versión>` | Constante en `snippets/_theme-sentry-release.liquid` (§5.4) |
| Etiqueta `store` | `request.host` (playlovetoys.ca / playlovetoys.com) | Liquid |
| Etiqueta `locale` | `request.locale.iso_code` | Liquid |
| Etiqueta `template` | `template.name` (y `template.suffix` si existe) | Liquid |
| Etiqueta `theme` | `Shopify.theme.name` (distingue `dev-ai`, `stage`, `main`) | Runtime |

En `editor` el SDK no se inicia (los errores del editor de temas no son del cliente). Decisión por defecto; se cambia en una línea si se quieren ver.

### 5.4 Release

Liquid no conoce el SHA del commit y el tema no tiene build, y `main` se publica con la integración GitHub de Shopify (lo que hay en la rama es lo que se sirve). Por eso el snippet `_theme-sentry-release.liquid` guarda la cadena del release y la escribe un workflow, no una persona: `.github/workflows/sentry-release.yml` corre en cada push a `main` (salvo los commits «Update from Shopify» de `shopify[bot]`, que son guardados del editor), escribe `AAAA.MM.DD-<sha corto>` (fecha en America/Toronto, SHA del commit que llegó a `main`) y hace commit a `main` con `[skip ci]`; la integración sincroniza ese commit al tema. Así cada publicación en producción tiene su release sin bump manual y Sentry marca qué issues son nuevos en ella. `dev-ai` y `stage` no tocan el archivo: sus temas (entorno `preview`) muestran el último release que bajó de `main`.

## 6. Filtrado de ruido

Objetivo: solo errores cuyo marco de pila sea código del tema.

```js
allowUrls: [
  // Assets del tema servidos por la tienda o por el CDN de Shopify
  /\/cdn\/shop\/t\/\d+\/assets\//,
  /cdn\.shopify\.com\/s\/files\/.+\/t\/\d+\/assets\//,
  // <script> en línea: el marco de pila es la URL de la propia página
  /^https:\/\/(www\.)?playlovetoys\.(ca|com)\/(?!cdn\/)/,
],
denyUrls: [
  /^(chrome|moz|safari(-web)?)-extension:\/\//,
  /\/cdn\/shopifycloud\//,
  /\/cdn\/wpm\//,
  /cdn\.shopify\.com\/extensions\//,
  /server\.avendano\.site/,
  /tracking\.aadigitalbusiness\.com/,
],
ignoreErrors: [
  /^Script error\.?$/,
  'ResizeObserver loop limit exceeded',
  'ResizeObserver loop completed with undelivered notifications',
],
```

- `allowUrls` filtra por los marcos de la pila, no por la URL de la página. S1 (2026-12-15) confirmó en ambas tiendas la ruta `/cdn/shop/t/169/assets/` para assets como `global.js`, `theme.css` y `plt-carousel.js`. No se observó una URL de la forma `cdn.shopify.com/s/files/.../t/<id>/assets/`; se conserva esa segunda expresión para cubrir el formato alternativo del CDN si aparece en otro tema o respuesta.
- La tercera expresión deja pasar los `<script>` en línea; excluye `/cdn/` para que no entren los scripts de Shopify (`/cdn/shopifycloud/`, `/cdn/wpm/`) que comparten dominio. Las apps que inyectan scripts en línea también tendrán la URL de la página como marco: si generan ruido, se filtran en `beforeSend` por el contenido del mensaje (S3).
- Los eventos sin pila no se filtran por `allowUrls`; por eso `ignoreErrors` cubre `Script error.`.

## 7. Muestreo, rendimiento y privacidad

**Muestreo**
- Errores: `sampleRate: 1.0` (todos). Con el filtro de §6 el volumen esperado es bajo; si se acerca a la cuota del plan, se baja aquí antes que tocar el filtro.
- Tracing: `tracesSampleRate` desde el ajuste `sentry_traces_sample_rate`. Por D5 se activa al **1 %** (el mínimo distinto de cero del ajuste): una de cada cien visitas lleva traza, suficiente para ver la petición, la carga de la página y los pasos previos alrededor de un error, sin agotar la cuota gratuita ni pesar en la página. Si en la primera semana el uso de la cuota lo permite y faltan indicios, se sube a 2–3 % sin cambiar código; si se acerca al límite, se vuelve a 0 y los errores siguen llegando completos.
- Session Replay: **no**. Decidido por Alejandro el 2026-12-15 (D3, §11): no lo quiere, ya tiene replay por otro medio.
- Decisión de configuración (2026-12-15, §11 D5): plan gratuito de Sentry; errores completos con su contexto, trazas limitadas al 1 % y sin Replay. Solo se captura la información necesaria para diagnosticar y resolver problemas, sin telemetría adicional.

**Peso**
- El loader pesa pocos KB y se carga asíncrono; el SDK se baja después. S1 dejó la línea base de Lighthouse (móvil, categoría Performance, ejecución 2026-12-15) en una plantilla de producto. La URL `.com` redirigió a `.ca` en este entorno, por lo que no constituye una medición independiente:

| URL solicitada | URL final | Performance | FCP | LCP | TBT | CLS | Speed Index | Solicitudes | Transferencia |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `playlovetoys.ca/products/lovense-solace-pro-ai-thrusting-stroker` | `.ca/...` | 80 | 1.7 s | 3.0 s | 430 ms | 0.006 | 4.2 s | 366 | 2,941 KiB |
| `playlovetoys.com/products/lovense-solace-pro-ai-thrusting-stroker` | `.ca/...?...` (redirección) | 74 | 2.2 s | 3.7 s | 400 ms | 0.006 | 5.0 s | 401 | 3,079 KiB |

Se repetirá la misma auditoría después de S2, con `sentry_enabled` apagado y encendido por separado, para atribuir cualquier cambio al loader.

**Privacidad (sin datos personales)**
- `sendDefaultPii: false` (sin IP ni cookies).
- `beforeSend` quita la query string y el fragmento de `event.request.url` y de los breadcrumbs de navegación y fetch (pueden llevar email, tokens de carrito o términos de búsqueda), y descarta cualquier `event.user`.
- Breadcrumbs de consola: solo `error` y `warn`. Breadcrumbs de clic (`ui.click`): se mantienen; registran el selector del elemento, no el texto escrito.
- No se llama a `Sentry.setUser`. Nunca se envían datos de `customer`.

**Consentimiento**
- Shopify expone el consentimiento de cookies con la Customer Privacy API. La respuesta HTML de ambas tiendas incluye los hooks de `consent-tracking-api`, pero una petición sin navegador/región no permite afirmar si el banner está visible; Alejandro debe confirmarlo en las regiones objetivo antes de activar el ajuste.
- Decisión por defecto: los errores sin datos personales se envían sin esperar consentimiento, como monitoreo técnico necesario para que la tienda funcione. Si Alejandro prefiere tratarlo como analítica, `sentryOnLoad` espera a `Shopify.customerPrivacy.analyticsProcessingAllowed()` y se pierden los errores de quien no acepte. **Pendiente de su decisión** (ver §11).

## 8. CSP y verificación tras publicar

**CSP**: el tema no declara una. Shopify envía sus propias cabeceras; S1 revisó el `HEAD` de ambas tiendas el 2026-12-15:

| Tienda | CSP observada | Resultado para Sentry |
| --- | --- | --- |
| `playlovetoys.ca` | `block-all-mixed-content; frame-ancestors 'none'; upgrade-insecure-requests` | No hay `script-src` ni `connect-src`; no bloquea el loader ni la ingesta HTTPS prevista |
| `playlovetoys.com` | `block-all-mixed-content; frame-ancestors 'none'; upgrade-insecure-requests` | No hay `script-src` ni `connect-src`; no bloquea el loader ni la ingesta HTTPS prevista |

No se activa Sentry en este ciclo. Si el proyecto usa un host de ingesta distinto, se debe repetir la comprobación con ese host antes de activar el ajuste.

**Verificación en cada tema** (S4, manual o con navegador):
1. Con `sentry_enabled` activo en el tema `dev-ai`, abrir una página de producto con `?plt_sentry_test=1`. El snippet, solo con ese parámetro y fuera de `production`, lanza `throw new Error('PLT Sentry test')` desde un asset del tema.
2. En Sentry aparece el evento con `environment: preview`, `theme`, `store`, `template`, el marco apuntando al asset y la URL sin query string.
3. Un error forzado desde la consola del navegador (marco no del tema) **no** aparece.
4. En producción, el parámetro no hace nada; se verifica que llegan errores reales o, si no hay en 48 h, que el loader carga (pestaña de red).

## 9. Theme Check y errores de Liquid

- CI ya corre Theme Check con baseline (`npm run check:theme-check`, 6 errores y 362 avisos). Sigue siendo la barrera para errores de Liquid detectables sin render. No se toca el baseline.
- Nuevo `scripts/check-liquid-errors.mjs` (S6), mismo patrón que `check-location-pages.mjs`: recorre un conjunto fijo de URLs en vivo (portada, colección, producto, búsqueda, carrito, una página de ciudad, un artículo) en las dos tiendas y sus idiomas, y falla si el HTML contiene `Liquid error` o `Liquid syntax error`. En CI solo corre `--self-test` con fixtures; contra la tienda se corre tras cada promoción a `main`.

## 10. Ciclos de implementación

Prefijo `S` (no usado en el backlog actual). Rama `agent/S<n>-<slug>`, PR a `dev-ai`, gates de `CONTRIBUTING.md`. Ninguno toca artefactos sincronizados del DS.

| ID | Tipo | Alcance | Prueba | Depende de |
| --- | --- | --- | --- | --- |
| S0 | Humano | Crear el proyecto `plt-liquid-theme` en `aa-digital-business`; anotar la clave pública del loader y el host de ingesta; reglas de alerta (§4). Decidir consentimiento (§7) | — | — |
| S1 | A | **Completado en PR #312:** confirmar con el HTML servido las rutas de assets para `allowUrls`; revisar cabeceras CSP de las dos tiendas; Lighthouse base en producto. Solo docs: completa §6 y §8 de este plan | Evidencia en el PR | — |
| S2 | I | **Completado en PR #313:** `snippets/_theme-sentry.liquid` (loader + `sentryOnLoad` con §5.3, §6, §7), `snippets/_theme-sentry-release.liquid`, render en `layout/theme.liquid` tras `content_for_header`, ajustes de §5.2 en `settings_schema.json` y locales. Apagado por defecto: sin cambio visible ni de red mientras `sentry_enabled` sea `false` | Gates; caso de harness `sentry-snippet` (apagado no pinta nada; encendido pinta el loader con la clave, `allowUrls` y sin `sendDefaultPii`; en `editor` no inicia) | S1 |
| S3 | I | **Completado en PR #315 y corrección #316:** `beforeSend` limpia URLs y breadcrumbs (§7), filtra mensajes de apps en línea si S4 muestra ruido y añade el gancho `?plt_sentry_test=1` fuera de producción | Harness con eventos de ejemplo: query string, fragmento, `from`/`to` y `user` eliminados; consola filtrada y clic reducido al selector | S2 |
| S4 | V | Activar el ajuste en el tema `dev-ai` (editor de temas) con la configuración de D5 (`sentry_traces_sample_rate` en 1 %, sin Replay; en los ajustes del Loader Script del proyecto en Sentry, rendimiento activado y Session Replay desactivado) y seguir §8: comprobar que un error de prueba llega con pila, release, etiquetas y breadcrumbs. Luego `stage`, luego `main` tras su promoción con aprobación de Alejandro | Evidencia en el PR de docs | S0, S3, promoción |
| S5 | I | **Completado en PR #317, reemplazado en `agent/ops-sentry-release-auto`:** el chequeo de CI que exigía cambiar a mano `_theme-sentry-release.liquid` en cada PR a `main` se sustituyó por el workflow `sentry-release.yml`, que escribe el release en cada push a `main` (§5.4) | Primer push a `main` tras la promoción: commit `chore(sentry): release …` de `github-actions[bot]` | S2 |
| S6 | I | **Completado en PR #318 y corrección #319:** `scripts/check-liquid-errors.mjs` (§9) con `--self-test` en CI; rechaza redirecciones para no validar otra tienda o locale | Self-test en CI; ejecución en vivo pendiente de una promoción a `main` | — |
| S7 | I (opcional) | Una semana después de S4: revisar en Sentry el uso de la cuota gratuita y si las trazas dan los indicios necesarios; ajustar `sentry_traces_sample_rate` entre 0 y 3 % según eso. Sin cambio de código | Dashboard de Sentry | S4 estable |

Activar el ajuste en un tema publicado y crear cosas en Sentry son pasos de Alejandro o de un agente con su autorización explícita; los ciclos de código terminan con el ajuste apagado.

## 11. Decisiones abiertas

| # | Decisión | Propuesta por defecto |
| --- | --- | --- |
| D1 | ¿Los errores esperan el consentimiento de cookies? | No: sin datos personales, se envían siempre |
| D2 | ¿Conectar el conector de Sentry de Claude a `aa-digital-business`? | Sí, para que los agentes lean issues y verifiquen S4 |
| D3 | ¿Session Replay? | **Decidido (Alejandro, 2026-12-15):** no. No lo quiere; ya tiene replay por otro medio |
| D4 | Formato de release | `AAAA.MM.DD-<sha corto>`, escrito automáticamente en cada push a `main` (§5.4) |
| D5 | Configuración al activar (S4 y S7) | **Decidido (Alejandro, 2026-12-15):** plan gratuito de Sentry, lo más básico posible. Objetivo, en sus palabras: «quiero obtener la información, solo la información que necesito para resolver los problemas». Errores siempre, cada uno con el contexto para arreglarlo: pila, archivo y línea, release, entorno, etiquetas (`store`, `locale`, `template`, `theme`), navegador y breadcrumbs (ya en S2 y S3). Trazas «limitadas, pero suficientes para darme los indicios que necesito para resolver el error»: 1 % de las visitas, revisable en S7. Sin Session Replay (lo tiene por otro medio). Sin logs ni otra telemetría |
