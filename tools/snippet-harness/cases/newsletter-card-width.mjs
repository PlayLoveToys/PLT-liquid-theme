/** Regression: the newsletter card must not collapse into a narrow column (blog "Learn, Grow, Connect"). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'newsletter-card-width';

export default async () => `<style>html { font-size: 62.5%; box-sizing: border-box; } *, *::before, *::after { box-sizing: inherit; } body { margin: 0; }</style>
<section class="plt-newsletter">
  <div class="d-card bg-base-100 theme-bordered theme-elevated plt-newsletter__card">
    <div class="d-card-body plt-newsletter__content">
      <h2 class="d-card-title theme-headline-lg">Learn, Grow, Connect</h2>
      <form class="plt-newsletter__form">
        <input class="d-input" type="email"><button class="d-btn d-btn-primary" type="submit">&rarr;</button>
      </form>
    </div>
  </div>
</section>`;

export async function verify({root}) {
  const {chromium} = await import('playwright');
  const css = fs.readFileSync(path.join(root, 'assets/theme.css'), 'utf8');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}});
      await page.goto(pathToFileURL(harnessOutPath(root, CASE)).href);
      await page.addStyleTag({content: css});
      const m = await page.evaluate(() => {
        const box = (s) => document.querySelector(s).getBoundingClientRect().width;
        return {
          card: box('.plt-newsletter__card'),
          content: box('.plt-newsletter__content'),
          body: getComputedStyle(document.querySelector('.plt-newsletter__content')).paddingLeft,
          overflow: document.documentElement.scrollWidth > innerWidth,
        };
      });
      if (width === 1440) assert.equal(Math.round(m.card), 576, `${width}: card width`);
      assert.equal(m.body, '0px', `${width}: no double padding`);
      assert.ok(m.content >= (width === 375 ? 220 : 400), `${width}: content width ${m.content}`);
      assert.equal(m.overflow, false, `${width}: horizontal overflow`);
      await page.screenshot({path: `/tmp/newsletter-${width}.png`});
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
