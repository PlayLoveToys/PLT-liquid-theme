/**
 * The free shipping threshold is a theme setting (settings.free_shipping_threshold, in the currency the
 * customer sees), not a number in the code: the note shows from that amount, hides when the setting is
 * empty, and [free_shipping_threshold] in merchant text (store-text) prints the same amount.
 */
import assert from 'node:assert/strict';
import {storeSettings} from '../lib/store-settings.mjs';

export default async function build({engine}) {
  const note = (price, settings) =>
    engine.parseAndRender("{% render 'free-shipping-note', price: price %}", {price, settings});
  const shown = async (price, settings) => /data-plt-free-shipping/.test(await note(price, settings));

  // The store's own value (75) keeps today's rule: from $75.00, not below.
  const store = storeSettings();
  assert.equal(store.free_shipping_threshold, 75);
  assert.equal(await shown(7500, store), true);
  assert.equal(await shown(7499, store), false);

  // Another store's threshold.
  assert.equal(await shown(4999, {free_shipping_threshold: 50}), false);
  assert.equal(await shown(5000, {free_shipping_threshold: 50}), true);
  // Empty or zero: no note at all.
  assert.equal(await shown(100000, {}), false);
  assert.equal(await shown(100000, {free_shipping_threshold: 0}), false);

  const text = (value, settings) => engine.parseAndRender("{% render 'store-text', text: value %}", {value, settings});
  assert.equal(await text('Free shipping over [free_shipping_threshold] CAD', store), 'Free shipping over $75 CAD');
  assert.equal(await text('From [free_shipping_threshold]', {free_shipping_threshold: 49.5}), 'From $49.50');
  assert.equal(await text('No token here', {}), 'No token here');
  assert.equal(await text('Free over [free_shipping_threshold].', {}), 'Free over .');

  return '<section class="case"><h3>Free shipping setting</h3><p>See assertions.</p></section>';
}
