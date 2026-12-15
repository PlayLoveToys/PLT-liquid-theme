import assert from 'node:assert/strict';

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
  assert.match(enabled, /\/cdn\\\/shop\\\/t\\\/\\d\+\\\/assets/);
  assert.match(enabled, /cdn\\\.shopify\\\.com\\\/s\\\/files/);
  assert.match(enabled, /initialScope/);
  assert.match(enabled, /store: 'playlovetoys\.ca'/);
  assert.match(enabled, /locale: 'en-CA'/);
  assert.match(enabled, /template: 'product\.quick'/);
  assert.doesNotMatch(enabled, /replaysSessionSampleRate|replaysOnErrorSampleRate|Replay/);
  return enabled;
};
