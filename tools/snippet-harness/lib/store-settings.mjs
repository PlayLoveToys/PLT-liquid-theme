/**
 * Theme settings for harness cases: config/settings_data.json ("current") with the store-specific
 * values that the theme repository no longer carries (the hreflang market map) taken from
 * fixtures/store-settings.json. The fixture models a store with two domains and four locales,
 * so snippets that read those settings render as they do on such a store.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const theme = path.resolve(here, '..', '..', '..');

export function storeSettings() {
  const raw = fs.readFileSync(path.join(theme, 'config', 'settings_data.json'), 'utf8');
  const current = JSON.parse(raw.replace(/^\s*\/\*[\s\S]*?\*\//, '')).current;
  const fixture = JSON.parse(fs.readFileSync(path.join(here, '..', 'fixtures', 'store-settings.json'), 'utf8'));
  return {...current, ...fixture};
}
