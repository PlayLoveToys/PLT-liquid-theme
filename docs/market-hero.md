# Market hero section

`sections/market-hero.liquid` shows a hero whose content comes from a metaobject entry, one entry per market
(language and country). A content system such as PLT-CMS publishes the entries; the theme only reads them. Any
store can use it: the metaobject type and the handle prefix are section settings.

## How an entry is chosen

For a visitor browsing in Spanish from the United States, with the handle prefix `home-`:

1. `home-es-us` (prefix + language + `-` + country)
2. `home-es` (prefix + language)
3. neither exists: the section renders nothing on the storefront. In the theme editor it shows a short notice
   naming the handles it looked for.

The language is `request.locale.iso_code` without its region and the country is `localization.country.iso_code`,
both lowercase. On a publishable definition only **active** entries are visible to the storefront.

## Settings

| Setting | Default | Meaning |
| --- | --- | --- |
| Metaobject type | `home_page` | Type of the metaobject definition |
| Handle prefix | `home-` | Start of each entry's handle |
| Height | Medium | DS Hero height (`plt-hero--sm/md/lg`) |
| Image overlay opacity | 30% | Overlay over the image, behind the text |

## Metaobject definition

The definition needs **storefront read access**. Fields the section reads (all optional; others are ignored):

| Key | Type | Renders as |
| --- | --- | --- |
| `hero_eyebrow` | single line text | Badge above the heading |
| `hero_heading` | single line text | Heading (h2; the header logo is the home page h1) |
| `hero_subheading` | single line text | Lead paragraph |
| `hero_body` | rich text | Body text |
| `hero_primary_cta_label`, `hero_primary_cta_url` | text, url | Primary button (needs both) |
| `hero_secondary_cta_label`, `hero_secondary_cta_url` | text, url | Outline button (needs both) |
| `hero_image_url` | url | Background image; a `cdn.shopify.com` URL gets a responsive `srcset` |

Links are used exactly as stored, so an absolute URL to another domain stays on that domain.

`sections_json` and the reference fields that PLT-CMS also sends are not read by this section yet.
