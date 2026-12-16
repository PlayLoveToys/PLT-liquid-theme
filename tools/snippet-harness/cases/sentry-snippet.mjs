import assert from 'node:assert/strict';
import vm from 'node:vm';

const baseSettings = {
  sentry_enabled: false,
  sentry_public_key: '',
  sentry_traces_sample_rate: 0,
};

const context = (settings) => ({
  settings: {...baseSettings, ...settings},
  request: {host: 'playlovetoys.ca', locale: {iso_code: 'en-CA'}},
  template: {name: 'product', suffix: 'quick'},
});

const render = (engine, settings) =>
  engine.parseAndRender("{% include '_theme-sentry' %}", context(settings));

export default async ({engine}) => {
  const disabled = await render(engine, {});
  assert.equal(disabled, '', 'disabled settings render no Sentry markup');

  const enabled = await render(engine, {
    sentry_enabled: true,
    sentry_public_key: 'public-key-fixture',
    sentry_traces_sample_rate: 0,
  });

  assert.match(enabled, /https:\/\/js\.sentry-cdn\.com\/public-key-fixture\.min\.js/);
  assert.match(enabled, /environment = 'preview'/);
  assert.match(enabled, /environment === 'editor'/);
  assert.match(enabled, /sampleRate: 1\.0/);
  assert.match(enabled, /tracesSampleRate: 0/);
  assert.match(enabled, /sendDefaultPii: false/);
  assert.match(enabled, /beforeSend: function \(event\)/);
  assert.match(enabled, /new URL\(value, window\.location\.origin\)/);
  assert.match(enabled, /delete event\.user/);
  assert.match(enabled, /breadcrumb\.category === 'console'/);
  assert.match(enabled, /breadcrumb\.category === 'ui\.click'/);
  assert.match(enabled, /plt_sentry_test=1/);
  assert.match(enabled, /PLT Sentry test/);
  assert.match(enabled, /\/cdn\\\/shop\\\/t\\\/\\d\+\\\/assets/);
  assert.match(enabled, /cdn\\\.shopify\\\.com\\\/s\\\/files/);
  assert.match(enabled, /initialScope/);
  assert.match(enabled, /store: 'playlovetoys\.ca'/);
  assert.match(enabled, /locale: 'en-CA'/);
  assert.match(enabled, /template: 'product\.quick'/);
  assert.doesNotMatch(enabled, /replaysSessionSampleRate|replaysOnErrorSampleRate|Replay/);

  const initCalls = [];
  const script = enabled.match(/<script>([\s\S]*?)<\/script>/)[1];
  const sandbox = {
    window: {
      location: {origin: 'https://playlovetoys.ca', search: ''},
      Shopify: {theme: {name: 'dev-ai'}},
    },
    URL,
    Sentry: {
      init: (options) => initCalls.push(options),
      setTag: () => {},
    },
  };
  vm.runInNewContext(script, sandbox);
  sandbox.window.sentryOnLoad();
  const event = initCalls[0].beforeSend({
    request: {url: 'https://playlovetoys.ca/products/demo?email=private@example.com#details'},
    user: {email: 'private@example.com'},
    breadcrumbs: [
      {category: 'console', level: 'info'},
      {category: 'console', level: 'error'},
      {
        category: 'navigation',
        data: {
          url: '/products/demo?token=private',
          from: 'https://playlovetoys.ca/search?q=private',
          to: 'https://playlovetoys.ca/products/demo?email=private@example.com',
        },
      },
      {category: 'fetch', message: 'https://playlovetoys.ca/cart.js?token=private'},
      {category: 'ui.click', message: 'typed private text', data: {selector: '#cart-button', text: 'private'}},
    ],
  });
  assert.equal(event.request.url, 'https://playlovetoys.ca/products/demo');
  assert.equal(event.user, undefined);
  assert.equal(event.breadcrumbs.length, 4);
  assert.equal(event.breadcrumbs[0].level, 'error');
  assert.equal(event.breadcrumbs[1].data.url, 'https://playlovetoys.ca/products/demo');
  assert.equal(event.breadcrumbs[1].data.from, 'https://playlovetoys.ca/search');
  assert.equal(event.breadcrumbs[1].data.to, 'https://playlovetoys.ca/products/demo');
  assert.equal(event.breadcrumbs[2].message, 'https://playlovetoys.ca/cart.js');
  assert.equal(event.breadcrumbs[3].data.selector, '#cart-button');
  assert.equal(Object.keys(event.breadcrumbs[3].data).length, 1);
  return enabled;
};
