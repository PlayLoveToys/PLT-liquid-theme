// Verify the shared DS canvas against remaining Dawn page-width wrappers.
// Uses the real compiled CSS, the real layout token alias, and a Dawn root scale.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const markup = `
<div class="plt-container" data-id="home-ds">Home DS</div>
<section class="page-width" data-id="legacy"><div data-id="legacy-inner">Home legacy</div></section>
<slider-component class="page-width page-width-desktop" data-id="slider"><div data-id="slider-inner">Home slider</div></slider-component>
<div class="page-width-desktop" data-id="desktop"><div data-id="desktop-inner">Desktop only</div></div>
<div class="plt-container plt-section-stack py-12" data-id="glossary"><div>Glossary term</div></div>
<div class="plt-container plt-container--content" data-id="content">Content</div>
<div class="plt-container plt-container--narrow" data-id="narrow">Narrow</div>
<div data-id="full">Full bleed</div>`;

export default async function build() {
  return markup;
}

export async function verify({root}) {
  const read = name => fs.readFileSync(path.join(root, name), 'utf8');
  const alias = read('layout/theme.liquid').match(/--page-width:\s*([^;]+);/)?.[1];
  assert.equal(alias, 'calc(var(--plt-page-width) + 2 * var(--plt-page-margin))');
  assert.match(read('sections/glossary-term.liquid'), /class="plt-container plt-section-stack py-12"/);
  const browser = await chromium.launch({headless: true, executablePath: process.env.PLT_CHROME_PATH || undefined});
  try {
    for (const width of [375, 768, 1440, 1920, 2560]) {
      const tab = await browser.newPage({viewport:{width,height:900}});
      try {
        await tab.setContent(`<!doctype html><html><head>
        <style>@layer legacy { ${read('assets/base.css')} }</style>
        <style>${read('assets/theme.css')}</style>
        <style>${read('assets/component-slider.css')}</style>
        <style>:root{--page-width:${alias};--grid-desktop-horizontal-spacing: 16px}html{box-sizing:border-box;font-size:${width<769?10:14.3}px}*,*::before,*::after{box-sizing:inherit}body{margin:0}</style>
        </head><body>${markup}</body></html>`);
        const m = await tab.evaluate(() => {
          const box = id => {
            const r = document.querySelector(`[data-id="${id}"]`).getBoundingClientRect();
            return {width:r.width,left:r.left};
          };
          return {home:box('home-ds'), glossary:box('glossary'), legacy:box('legacy-inner'), slider:box('slider-inner'), desktop:box('desktop-inner'), content:box('content'), narrow:box('narrow'), full:box('full'), overflow:document.documentElement.scrollWidth>innerWidth};
        });
        const gutter = Math.min(48, Math.max(24,24+(width-320)*24/960));
        const expected = Math.min(width - 2*gutter,2288);
        const near = (a,b,label) => assert.ok(Math.abs(a-b)<=1,`${width}px ${label}: ${a} vs ${b}`);
        near(m.home.width,expected,'DS maximum');
        for (const [name,box] of Object.entries({glossary:m.glossary,legacy:m.legacy,slider:m.slider,...(width>=990?{desktop:m.desktop}:{})})) {
          near(box.width,m.home.width,`${name} content width`);
          near(box.left,m.home.left,`${name} left edge`);
        }
        near(m.content.width,Math.min(expected,1152),'content cap');
        near(m.narrow.width,Math.min(expected,768),'narrow cap');
        near(m.full.width,width,'full bleed');
        assert.equal(m.overflow,false,`${width}px overflow`);
        if (process.env.PLT_SCREENSHOT_DIR) {
          fs.mkdirSync(process.env.PLT_SCREENSHOT_DIR,{recursive:true});
          await tab.screenshot({path:path.join(process.env.PLT_SCREENSHOT_DIR,`liquid-page-width-${width}.png`)});
        }
      } finally { await tab.close(); }
    }
  } finally { await browser.close(); }
}
