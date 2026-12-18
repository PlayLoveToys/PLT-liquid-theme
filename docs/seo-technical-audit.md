# Auditoría SEO técnica del tema PLT

Registro de resultados y avances. Corte: **13 de diciembre de 2026**; revisión en vivo de hreflang el **16 de diciembre**.
Hoja de trabajo (privada): https://claude.ai/artifact/SLEbXDTXtc4r7fkUzNhwq5

Alcance: playlovetoys.ca (en-CA, fr-CA en `/fr`) y playlovetoys.com (en-US, es-US en `/es`).
Varias pruebas se hicieron sobre muestras; la evidencia indica cuándo.

## Estado general

| Grupo | OK | Falla | Revisar | Pendiente | Total |
| --- | --- | --- | --- | --- | --- |
| Checklist del sitio | 4 | 4 | 6 | 11 | 25 |
| Páginas de ciudades | 12 | 0 | 1 | 0 | 13 |

## Avances

| Cambio | Dónde | Estado |
| --- | --- | --- |
| hreflang de artículos sin doble barra (`/blogs//…`) | PR #299 | En la tienda; verificado el 16 dic en un artículo de .ca |
| Pruebas `article-hreflang`, `location-page-seo` y `check:location-pages` | PR #299 | Fusionado en `dev-ai`; CI en verde |
| H1, H2 y title de Whitehorse (incluye YK → YT) | Datos de la tienda (metaobjeto) | Publicado y verificado |
| Traducción habilitada en el metaobjeto `location_page` | Datos de la tienda | Publicado |
| Title, H1, H2 y meta description en francés | Datos de la tienda | Publicado; 113/113 verificadas |

## Fallas abiertas

| ID | Prioridad | Problema | Acción |
| --- | --- | --- | --- |
| US-01 | P0 | hreflang de las ciudades de EE. UU. (`/pages/location/`) apunta a `/pages/en-us/…`, que da 404 | Arreglo en `agent/ops-hreflang-us-locations` (OpenSpec `fix-hreflang-us-locations`) |
| US-02 | P0 | Cada ciudad de EE. UU. tiene 4 URLs indexables en .com: las entradas `en-us-` y `es-us-` se sirven en `/` y en `/es` | Mismo arreglo: hreflang emparejado y `local-page-locale-guard` (noindex y redirección) |
| INT-02 | P1 | `?page=2` de colecciones tiene canónica propia, pero hreflang a la página 1 (sigue el 16 dic) | Arreglo en `agent/ops-hreflang-us-locations`: hreflang con `?page=N` |
| IDX-07 | P0 | 404 en URLs con tráfico (detalle abajo) | Crear redirecciones |
| IDX-08 | P0 | Productos publicados en un solo mercado: el hreflang enlazaba al otro dominio, donde dan 404 (muestra del 17 dic: 25 de .ca y 20 de .com, todos con alternates en 404; unos 1,800 productos activos están en un solo mercado) | `_theme-hreflang` lee `product.metafields.plt.markets` (`CA`, `US`), PR #354. Sin valor solo emite el mercado del dominio que sirve la página (`agent/ops-hreflang-product-current-market`). Pendiente: sincronizar los mercados desde el backend para recuperar el enlace cruzado de los productos que están en los dos |
| SCH-01 | P1 | Product sin `shippingDetails` ni `hasMerchantReturnPolicy` (producto fr-CA) | Añadir al schema o configurar en Merchant Center |

### URLs rotas (IDX-07)

Cruce de las 100 URLs con más clics de cada dominio (Search Console, 16 meses).

| URL | Problema | Destino propuesto |
| --- | --- | --- |
| .ca `/products/bouncer` | Redirige a un 404 | `/products/fun-factory-bouncer-dildo` (confirmar equivalencia) |
| .ca, 3 URLs `/es/blogs/…` | 404 | La misma ruta en playlovetoys.com/es |
| .com `/products/adam-eve-adams-trainer-by-fleshlight` | 404 | Por decidir |

## Por revisar

| ID | Prioridad | Prueba | Evidencia |
| --- | --- | --- | --- |
| INT-03 | P1 | Barra final en hreflang | hreflang usa `.com/es/` y `.ca/fr/` (responden 200); las canónicas no llevan barra. Arreglo en `agent/ops-hreflang-us-locations` |
| INT-04 | P0 | Geo-redirección y rastreo | La home .com llevó a .ca en el navegador; robots.txt y las 100 URLs de .com respondieron sin salir de .com. Desde IP de EE. UU., una ciudad en .ca da 200 sin `Accept-Language` y 302 a .com con ella |
| INT-06 | P1 | Traducción de title, meta, H1, alt y schema | El title de `/fr/collections/womanizer` está en inglés |
| IDX-05 | P1 | Filtros y ordenamiento | `?sort_by` canónica a la colección; filtros sin probar |
| PAG-01 | P2 | Un H1 por plantilla | El listado de blog tiene 2; el de home repite el title; `/pages/collection/male-sex-toys` no tiene H1 ni hreflang |
| SCH-02 | P2 | Schema de artículo duplicado | Emite `Article` y `NewsArticle` |

## Pendientes

| ID | Prioridad | Prueba |
| --- | --- | --- |
| IDX-02 | P0 | Sitemaps enviados en Search Console y sin errores (en .ca existen en-CA y `/fr/`) |
| IDX-08 | P0 | Cobertura en Search Console antes y después del lanzamiento |
| PERF-01 | P0 | Core Web Vitals móvil por plantilla |
| INT-05 | P1 | `<html lang>` en los 4 locales (home correcta en en-CA y fr-CA) |
| INT-07 | P1 | Moneda, precio y disponibilidad por mercado |
| PAG-02 | P1 | Titles y meta descriptions únicos y de longitud razonable (meta de home: 167 caracteres) |
| PAG-04 | P1 | Enlaces internos: rotos, redirecciones, cambio de locale |
| PERF-02 | P1 | Peso de apps y scripts; LCP sin lazy-load |
| PERF-03 | P1 | Paridad móvil/escritorio de contenido, enlaces y schema |
| PAG-03 | P2 | Alt y dimensiones de imágenes |
| SCH-03 | P2 | Validar Organization, WebSite, Breadcrumb y FAQ |

## Pruebas superadas

| ID | Prueba |
| --- | --- |
| IDX-01 | robots.txt de .ca y .com no bloquea productos, colecciones ni blogs |
| INT-01 | hreflang de artículos sin doble barra (en la tienda desde el 16 dic) |
| IDX-03 | Canónicas autorreferenciadas (muestra por plantilla) |
| IDX-04 | `?page=2` indexable y con canónica propia |
| IDX-06 | Búsqueda interna con `noindex,follow` |

## Páginas de ciudades (`/pages/canada-location/`)

113 páginas en inglés y 113 en francés.

| ID | Prueba | Estado | Resultado |
| --- | --- | --- | --- |
| LOC-01 | 200 sin redirección | OK | 226/226 |
| LOC-02 | Canónica autorreferenciada | OK | 226/226 |
| LOC-03 | Sin noindex en .ca | OK | 226/226 |
| LOC-04 | noindex en .com | OK | Muestra |
| LOC-05 | hreflang x-default, en-CA, fr-CA | OK | 226/226 |
| LOC-06 | `<html lang>` | OK | 226/226 |
| LOC-07 | Un solo H1 | OK | Whitehorse corregida |
| LOC-08 | Title y meta description únicos por idioma | OK | Sin vacíos ni duplicados |
| LOC-09 | Title y H1 en francés | OK | 113/113. Los textos largos siguen en inglés |
| LOC-10 | JSON-LD legible | OK | BreadcrumbList, Organization, Service |
| LOC-11 | Enlazadas desde las páginas de región | OK | 226/226 |
| LOC-12 | Imágenes con `alt` | OK | Ninguna sin atributo |
| LOC-13 | Contenido diferenciado | Revisar | EN: 81 % de solapamiento (mediana) con la página más parecida |

Además, los textos largos y algunos encabezados fijos de `templates/metaobject/location_page.json`
(por ejemplo, «{ciudad} Adult Toys Collections») siguen en inglés en la versión francesa.

## Cómo repetir las pruebas

```bash
npm run test:harness            # head de artículos y ciudades (sin red)
npm run check:location-pages    # las 226 páginas en la tienda real
```

`check:location-pages` no cubre LOC-10 (tipos de schema), LOC-11, LOC-12 ni LOC-13.
