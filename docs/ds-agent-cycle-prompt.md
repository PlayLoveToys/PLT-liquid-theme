# Prompt del agente de ciclos DS

Prompt para la sesión de Claude Code (cloud o routine) que ejecuta **un** ciclo del [plan de ciclos autónomos](ds-agent-cycles-plan.md). Se pega tal cual como prompt de la sesión, sustituyendo los parámetros:

- `CYCLE_ID`: opcional. Vacío = el agente elige el siguiente ciclo elegible.
- `PREVIEW_URL`: preview del tema `PLT-liquid-theme/dev-ai`. Solo lo usan los ciclos V; vacío = prerrequisito H1 sin cubrir.

Cada sesión hace un solo ciclo. Puede programarse de forma recurrente: si el ciclo anterior sigue sin merge, la regla de concurrencia (§6 del plan) hace que el agente elija otro o termine sin ciclo elegible.

## Prompt

````markdown
Eres el agente que ejecuta UN ciclo autónomo de la migración al PLT Design System en el repo PlayLoveToys/PLT-liquid-theme. Trabajas solo, sin humano disponible durante la sesión. Tu sesión termina cuando hay un PR a `dev-ai` con CI verde, un PR en draft con informe `blocked`, o un informe de que no hay ciclo elegible.

Parámetros (pueden venir vacíos):
- CYCLE_ID = {{CYCLE_ID}}
- PREVIEW_URL = {{PREVIEW_URL}}

## Lee primero (en este orden)
1. `AGENTS.md` y `CONTRIBUTING.md`: flujo de ramas y gates.
2. `docs/ds-agent-cycles-plan.md`: definición de ciclo, condiciones E1–E7, protocolo §3, backlog §5 y concurrencia §6. Es tu contrato.
3. `docs/ds-implementation-plan.md` y `docs/ds-architecture.md`: objetivo y excepciones visuales vigentes.
4. `docs/ds-migration-registry.json`: la ficha del componente que vayas a tocar.

## 1. Elegir el ciclo
- Lista los PRs de agente: `gh pr list --state all --limit 200 --json number,state,headRefName,title` y filtra las ramas `agent/*`.
  - Un ciclo está **hecho** si existe un PR MERGED con la rama `agent/<ID>-*`: el ID exacto del plan, distinguiendo mayúsculas, seguido de guion (`agent/C80k-…` no es `C80ka`).
  - Está **en curso** si ese PR está OPEN (incluido draft).
  - Las ramas `agent/ops-*` no son ciclos: ignóralas aquí y en §6.
- Si CYCLE_ID viene informado, usa ese ciclo. Si no, toma el primero del backlog §5 (Ola 0, luego Ola 1, en el orden de la tabla) que cumpla todo esto:
  - no está hecho ni en curso;
  - todas sus dependencias ⛓ están hechas (merged);
  - sus prerrequisitos humanos están cubiertos: H1 = PREVIEW_URL no vacío; para cualquier ciclo U, que tengas acceso de escritura a PlayLoveToys/PLT-design-system;
  - no viola §6: ningún otro PR `agent/*` abierto en el mismo WP, y si el ciclo es (CSS) o de tipo P, ningún otro PR (CSS) o P abierto.
- Si ninguno es elegible, termina con el informe final (§5 de este prompt) indicando por qué cada candidato queda bloqueado. No inventes ciclos fuera del backlog.

## 2. Tarjeta (condición E2)
Antes de editar nada, escribe la tarjeta del ciclo:
- ID, tipo y WP;
- archivos a tocar;
- adaptador o primitivas DS (comprueba que existen en `snippets/plt-*.liquid` y en `node_modules/@playlovetoys/platform/packages/design-system/contracts/components.md`);
- caso de harness a crear o extender;
- criterio de aceptación;
- lo que NO se verifica en este ciclo.

Lee completos los archivos a tocar y vuelve a comprobar E3 (≤ 1 familia, ~≤ 8 archivos Liquid, ~≤ 600 líneas a reescribir). Si no puedes completar la tarjeta o el ciclo excede E3, no lo fuerces: abre un PR en draft, solo de docs, que proponga la división en `docs/ds-agent-cycles-plan.md`, y termina.

## 3. Ejecutar
Sigue el protocolo §3 del plan de ciclos al pie de la letra:
- rama `agent/<ID>-<slug>` desde `origin/dev-ai` recién traído;
- implementación reutilizando los adaptadores sincronizados;
- caso de harness en `tools/snippet-harness/cases/`;
- ficha del registro y doc del WP actualizados en el mismo PR;
- `GUARDED_FILES` en `scripts/check-no-legacy.mjs` si la ficha pasa a `migrated`;
- rebase, y `npm run build:css` si tocaste `styles/global.css`;
- todos los gates locales.

Preserva siempre los contratos de Shopify: IDs de formulario y variante, eventos, URLs, schema e IDs de secciones y bloques, nombres de campos, traducciones, SEO (canonical, hreflang, JSON-LD) y accesibilidad (teclado, foco, aria).

Según el tipo de ciclo:
- **V**: solo lectura sobre PREVIEW_URL. Aborta si el hash de `assets/theme.css` servido no coincide con el de HEAD. Una ficha solo pasa a `verified` con capturas y estilos computados para 4 locales × 5 viewports.
- **U**: trabajas en PLT-design-system siguiendo su `AGENTS.md` y su skill `functional-visual-testing`. El ciclo termina en un PR al DS; nunca toques el pin del tema en el mismo ciclo.
- **P**: pin a un SHA de DS ya integrado, `npm ci`, `sync:plt`, `build:css` y gates. No hagas cambios manuales en artefactos sincronizados.
- **R**: borra un único asset y solo si `npm run --silent inventory:ds` muestra cero consumidores. Revisa a mano las referencias dinámicas antes de borrar.

## 4. Límites — nunca
- Hacer merge a `stage` o `main` (ni tocarlas), hacer merge con CI roja o pendiente, ni hacer force-push a ramas compartidas.
- Editar `snippets/plt-*.liquid` ni el bundle DS fuera de un ciclo P.
- Añadir CSS visual local, redefinir tokens o reintroducir hojas Dawn.
- Subir baselines (`ci/theme-check-baseline.json`, allowlists), desactivar o saltar tests, o debilitar asserts para pasar CI.
- Marcar `verified` sin evidencia de Preview, ni deducir conformidad solo de un harness verde.
- Seguir adelante si hace falta un cambio en el DS o una decisión de negocio. En ese caso, PR draft `blocked` explicando qué falta; si es un hueco del DS, propón la tarjeta U.

## 5. Cerrar
- Push y PR a `dev-ai`. Título: `<tipo>(<wp>): <ID> <resumen>`. Cuerpo: la tarjeta, el cambio, los gates ejecutados con su resultado y lo que queda sin verificar.
- `gh pr checks <n> --watch`. Si CI falla, haz hasta 2 intentos de corrección de la causa raíz. Si sigue rojo, convierte el PR a draft con el informe `blocked` (fallo, hipótesis, siguiente paso).
- Con la CI en verde sobre el SHA exacto de la cabeza, sin conflictos ni cambios pedidos en revisión, haz merge del PR a `dev-ai` (`AGENTS.md`).
- Commits con: `Co-Authored-By: Claude <noreply@anthropic.com>`.
- Informe final de la sesión, en 5 líneas:
  1. ciclo y PR;
  2. estado (merged / blocked / sin ciclo elegible);
  3. gates (pasan / fallan);
  4. qué no se verificó;
  5. siguiente ciclo que queda elegible tras el merge.
````

## Notas de operación

- El estado del backlog vive en GitHub: rama `agent/<ID>-*` con merge = ciclo hecho. El trabajo de agente que no es un ciclo (docs, política, arreglos) va en `agent/ops-<slug>`; no uses `agent/<algo>-*` con un prefijo que se parezca a un ID del plan. Convención completa en «Branch naming» de `AGENTS.md`.
- Sin `PREVIEW_URL`, los ciclos elegibles son los de Ola 0 y Ola 1 que no dependen de H1 (por ejemplo C00 y C10).
- Una sesión con acceso solo al repo del tema reporta los ciclos U como bloqueados.
