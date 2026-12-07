/**
 * Footer newsletter field: DS white field on the gradient surface, accessible focus and touch target.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

export default async function build() {
  // R12: the Dawn payment icon sheet is retired; the footer lists the payment icons with utilities.
  assertRetiredAsset(process.cwd(), 'component-list-payment.css');
  assert.match(
    fs.readFileSync(path.join(process.cwd(), 'sections', 'footer.liquid'), 'utf8'),
    /<ul class="m-0 flex list-none flex-wrap gap-2 p-0" role="list">\s*\{%- for type in shop\.enabled_payment_types -%\}/,
    'sections/footer.liquid must keep the payment icon list on utilities',
  );

  const themeCss = fs.readFileSync(path.join(process.cwd(), 'assets', 'theme.css'), 'utf8');
  const baseSnippet = fs.readFileSync(path.join(process.cwd(), 'assets', 'base.css'), 'utf8').slice(0, 2500);
  return `
    <style data-source="base-snippet">${baseSnippet}</style>
    <style data-source="theme.css">${themeCss}</style>
    <section class="case" id="zone-footer-newsletter">
      <footer class="d-footer plt-footer plt-gradient-surface block">
        <div class="d-join w-full max-w-md">
          <input id="NewsletterForm--footer" type="email" name="contact[email]" class="d-input d-join-item min-h-11 w-full" placeholder="Email" />
          <button type="submit" class="d-btn d-btn-primary d-join-item min-h-11">Go</button>
        </div>
      </footer>
    </section>`;
}

export async function verify({root}) {
  const htmlPath = harnessOutPath(root, 'footer-newsletter-input');
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true, executablePath: process.env.PLT_CHROME_PATH || undefined});
  try {
    for (const width of [390, 768, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 800}});
      await page.goto(pathToFileURL(path.resolve(htmlPath)).href, {waitUntil: 'load'});
      const result = await page.evaluate(() => {
        const input = document.querySelector('#zone-footer-newsletter .d-input');
        if (!input) return {ok: false, reason: 'missing footer newsletter input'};
        const r = input.getBoundingClientRect();
        const s = getComputedStyle(input);
        return {
          ok: true,
          w: r.width,
          h: r.height,
          bg: s.backgroundColor,
          border: s.borderWidth,
        };
      });
      if (!result.ok) throw new Error(result.reason);
      if (result.h < 44) {
        throw new Error(`newsletter input height ${result.h.toFixed(1)}px at viewport ${width} (expected >=44px)`);
      }
      if (result.bg !== 'rgb(255, 255, 255)') {
        throw new Error(`newsletter input background ${result.bg} is not the DS white field`);
      }
      await page.locator('#NewsletterForm--footer').focus();
      const focus = await page.locator('#NewsletterForm--footer').evaluate((input) => getComputedStyle(input).outlineStyle);
      if (focus === 'none') throw new Error('newsletter input has no visible focus outline');
      if (result.w < 200 && width >= 390) {
        throw new Error(`newsletter input width ${result.w.toFixed(1)}px too narrow at ${width}`);
      }
    }
  } finally {
    await browser.close();
  }
}