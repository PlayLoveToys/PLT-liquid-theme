// Fixtures for snippets/article-card.liquid → DS Editorial Card (plt-article-card).
export default async ({engine}) => {
  engine.registerFilter('image_url', (source) => {
    if (!source) return '';
    if (typeof source === 'string') return source;
    return source.src || source.url || '';
  });
  // Shopify `date: format: 'date'` → localized long date; liquidjs has no named formats.
  engine.registerFilter('date', () => 'November 12, 2026');
  engine.registerFilter('truncate', (value, length = 50) => {
    const text = String(value ?? '');
    return text.length > length ? `${text.slice(0, length)}…` : text;
  });
  engine.registerFilter('truncatewords', (value, count = 50) => {
    const words = String(value ?? '')
      .split(/\s+/)
      .filter(Boolean);
    return words.length > count ? `${words.slice(0, count).join(' ')}…` : words.join(' ');
  });
  engine.registerFilter('strip_html', (value) =>
    String(value ?? '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  );

  const article = {
    id: 42,
    title: 'How we pick materials for intimate toys',
    url: '/blogs/news/how-we-pick-materials',
    author: 'Play Love Toys',
    published_at: '2026-11-12',
    excerpt: '<p>A short look at body-safe materials &amp; why we care about certifications.</p>',
    content: '',
    comments_count: 3,
    blog: {title: 'News', url: '/blogs/news'},
    image: {
      src: {
        width: 1200,
        alt: 'Article cover',
      },
      width: 1200,
      height: 800,
      aspect_ratio: 1.5,
      alt: 'Article cover',
      src: 'https://cdn.shopify.com/s/files/1/0533/2089/files/placeholder-images-image_large.png',
    },
  };

  const data = {
    settings: {
      blog_card_style: 'standard',
      blog_card_color_scheme: 'scheme-1',
      badge_position: 'bottom left',
      page_width: 1200,
      color_schemes: {scheme_1: {}},
    },
    blog: {comments_enabled: true, title: 'News'},
    section: {settings: {media_height: 'adapt'}},
    article,
  };

  const withBadge = await engine.parseAndRender(
    `{% render 'article-card',
      blog: blog,
      article: article,
      show_image: true,
      show_date: true,
      show_author: true,
      show_badge: true,
      show_excerpt: true,
      media_aspect_ratio: 1.5
    %}`,
    data,
  );

  const withoutBadge = await engine.parseAndRender(
    `{% render 'article-card',
      blog: blog,
      article: article,
      show_image: true,
      show_date: true,
      show_author: true,
      show_badge: false,
      media_aspect_ratio: 1.5
    %}`,
    data,
  );

  const pageBadge = await engine.parseAndRender(
    `{% render 'plt-article-card', title: 'Shipping policy', url: '/pages/shipping', meta: 'Page', action_label: 'Read more' %}`,
    {},
  );

  const noImage = await engine.parseAndRender(
    `{% render 'article-card', article: article, show_image: false, show_date: true, show_excerpt: true %}`,
    data,
  );

  const dsReference = `
    <div style="display:flex;gap:12px;align-items:flex-start;flex-wrap:wrap">
      <span class="d-badge theme-label-bold">Blog</span>
      <span class="d-badge theme-label-bold">Page</span>
      <span class="d-badge d-badge-secondary theme-label-bold">Sale</span>
    </div>`;

  const cell = (html) =>
    `<div class="harness-article-card-cell" style="width:18rem;max-width:100%">${html}</div>`;

  return `
    <section class="case"><h3>Article card — with blog badge</h3>
      <div class="row">${cell(withBadge)}</div></section>
    <section class="case"><h3>Article card — without badge</h3>
      <div class="row">${cell(withoutBadge)}</div></section>
    <section class="case"><h3>Article card — no image</h3>
      <div class="row">${cell(noImage)}</div></section>
    <section class="case"><h3>Search page result (main-search markup)</h3>
      <div class="row">${cell(pageBadge)}</div></section>
    <section class="case"><h3>DS d-badge reference</h3>${dsReference}</section>`;
};

export async function verify({root}) {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const page = fs.readFileSync(path.join(root, 'tools', 'snippet-harness', '.out', 'article-card.html'), 'utf8');
  const html = page.slice(page.indexOf('<body'));
  const cards = html.match(/<article class="d-card[^"]*plt-editorial-card/g) ?? [];
  if (cards.length < 4) throw new Error(`expected 4 editorial cards, got ${cards.length}`);
  if (/class="card\b|card__inner|article-card__/.test(html)) throw new Error('legacy Dawn card markup rendered');
  if (/&amp;amp;|&lt;p&gt;/.test(html)) throw new Error('excerpt double-escaped or HTML leaked');
  if (!html.includes('Blog · November 12, 2026 · Play Love Toys')) throw new Error('meta line missing badge/date/author');
}
