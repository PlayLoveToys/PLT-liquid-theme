import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const THEME_DIRS = ['assets', 'blocks', 'config', 'layout', 'sections', 'snippets', 'templates'];

/** R cycles: a retired Dawn asset is deleted and no theme file names it. */
export function assertRetiredAsset(root, filename) {
  assert.equal(fs.existsSync(path.join(root, 'assets', filename)), false, `assets/${filename} must stay deleted`);
  for (const dir of THEME_DIRS) {
    for (const entry of fs.readdirSync(path.join(root, dir), {recursive: true, withFileTypes: true})) {
      if (!entry.isFile() || !/\.(?:liquid|json|js|css)$/.test(entry.name)) continue;
      const file = path.join(entry.parentPath ?? entry.path, entry.name);
      // Shopify's Ajax endpoint /cart.js and templates/cart.json are not the retired asset cart.js (R18).
      const source = fs.readFileSync(file, 'utf8').replace(/(?<!assets)\/cart\.js\b|cart\.json\b/g, '');
      assert.ok(
        !source.includes(filename),
        `${path.relative(root, file)} still references ${filename}`,
      );
    }
  }
}
