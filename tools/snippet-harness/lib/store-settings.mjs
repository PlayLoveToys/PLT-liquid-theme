/**
 * The store's theme settings as saved in config/settings_data.json ("current"), so harness
 * cases render snippets that read settings (the hreflang market map, for example) with the
 * values the live store uses.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const theme = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

export function storeSettings() {
  const raw = fs.readFileSync(path.join(theme, 'config', 'settings_data.json'), 'utf8');
  return JSON.parse(raw.replace(/^\s*\/\*[\s\S]*?\*\//, '')).current;
}
