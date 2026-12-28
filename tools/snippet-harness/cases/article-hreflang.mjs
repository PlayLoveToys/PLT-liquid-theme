/**
 * _theme-hreflang on articles. Shopify's article.handle already is "blog-handle/post-handle",
 * so the alternates must not repeat (or leave an empty slot for) the blog segment.
 */
import assert from 'node:assert/strict';
import {storeSettings} from '../lib/store-settings.mjs';

export default async function build({engine}) {
  const settings = storeSettings();
  const render = async (article) => {
    const html = await engine.parseAndRender("{% render '_theme-hreflang', request: request, article: article %}", {
      settings,
      request: {page_type: 'article', host: 'playlovetoys.ca'},
      article,
    });
    return Object.fromEntries(
      [...html.matchAll(/hreflang="([^"]*)"\s+href="([^"]*)"/g)].map((match) => [match[1], match[2]]),
    );
  };
  const path = 'blogs/news/my-post';
  const expected = {
    'x-default': `https://playlovetoys.com/${path}`,
    'en-US': `https://playlovetoys.com/${path}`,
    'es-US': `https://playlovetoys.com/es/${path}`,
    'en-CA': `https://playlovetoys.ca/${path}`,
    'fr-CA': `https://playlovetoys.ca/fr/${path}`,
  };

  assert.deepEqual(await render({handle: 'news/my-post'}), expected);
  assert.deepEqual(await render({handle: 'news/my-post', blog: {handle: 'news'}}), expected);

  return '<section class="case"><h3>Article hreflang</h3><p>Head tags only; see assertions.</p></section>';
}
