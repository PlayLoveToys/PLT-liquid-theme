// WP-09 (C73): the customer order page on DS primitives — sections/main-order.liquid (SectionHeader h1, return d-link,
// order title h2 theme-headline-sm, the details table as a daisyUI d-table inside overflow-x-auto, product / tracking
// links as d-link, billing / shipping addresses in a two-column flex on desktop) in the DS page container; no Dawn customer
// sheet or hidden-text utility markup. The discount icon keeps the legacy svg-wrapper class (base.css sizes svg to its
// box) plus a size utility. component-price.css stays loaded (unlayered, as in production) for .regular-price / .unit-price.
//
// Renders the real section (schema stripped; the unit-price snippet render is stubbed — its doc block carries example
// {% render %} tags the harness engine cannot resolve — and asserted statically instead) with fixtures for order,
// line_items (variant, properties, discounts, fulfillment, unit price), shipping_methods, tax_lines, duties, refunds
// and format_address. Static checks: schema unchanged; component-price.css kept, customer.css gone; table ids
// (Column*/Row*), headers, roles, data-label, links, tfoot rows. Browser checks at 375 and 1440 px with Dawn base.css
// in the legacy layer, the Dawn root scale and the EX-4 floors: DS table / headline / link styles equal DS probes, text
// legibility, addresses stacked on phones and side by side on desktop, the table scrolls inside its wrapper on phones,
// no horizontal page overflow.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';
import {assertRetiredAsset} from '../lib/assert-retired-asset.mjs';

const CASE = 'customer-order';

const LEGACY =
  /class="[^"]*(?<![\w:-])(?:customer|order-details|properties|fulfillment|cart-discount|visually-hidden|page-width)(?=[\s"])/;

// layout/theme.liquid: Dawn root scale (max of 62.5% and 62.5% × body scale 1.1 × breakpoint scale, schema defaults)
// and the EX-4 readability floors on the rem tokens, so the measured sizes are the storefront's.
const DAWN_ROOT = `<style data-harness="dawn-root-type">
  :root { --font-body-scale: 1.1; --font-scale-mobile: 0.8; --font-scale-tablet: 1; --font-scale-desktop: 1.1; --font-scale-widescreen: 1.2; --font-scale-fullhd: 1.3; }
  html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-mobile) * 62.5%)); }
  body { font-size: 1.5rem; margin: 0; }
  @media screen and (min-width: 769px) { html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-tablet) * 62.5%)); } }
  @media screen and (min-width: 1024px) { html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-desktop) * 62.5%)); } }
  @media screen and (min-width: 1216px) { html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-widescreen) * 62.5%)); } }
  @media screen and (min-width: 1408px) { html { font-size: max(62.5%, calc(var(--font-body-scale) * var(--font-scale-fullhd) * 62.5%)); } }
  :root {
    --text-xs: max(12px, 0.75rem); --text-sm: max(14px, 0.875rem); --text-base: max(16px, 1rem); --text-lg: max(18px, 1.125rem);
    --plt-text-body: max(16px, clamp(1.0625rem, calc(1.0417rem + 0.1042vw), 1.125rem));
    --plt-text-subtitle: max(18px, clamp(1.15rem, calc(1.0833rem + 0.3333vw), 1.35rem));
    --plt-text-title: max(22px, clamp(1.375rem, calc(1.25rem + 0.625vw), 1.75rem));
    --plt-text-heading: max(20px, clamp(1.25rem, calc(1.0833rem + 0.8333vw), 1.75rem));
    --plt-text-display: max(36px, clamp(2.25rem, calc(1.8333rem + 2.0833vw), 3.5rem));
  }
</style>`;

const address = (first) => ({
  first_name: first,
  last_name: 'Ruiz',
  company: '',
  address1: '101 Main Street',
  address2: '',
  city: 'Toronto',
  country: 'Canada',
  province: 'Ontario',
  zip: 'M5V 1A1',
  phone: '+1 555 0100',
});

const LINE_FULL = {
  key: 'abc123',
  title: 'The Inventory Snowboard',
  url: '/products/the-inventory-snowboard',
  sku: 'SKU-154',
  quantity: 2,
  original_price: 70000,
  final_price: 60000,
  original_line_price: 140000,
  final_line_price: 120000,
  variant: {title: '154 cm'},
  product: {has_only_default_variant: false},
  selling_plan_allocation: null,
  properties: [['Color', 'Blue'], ['_internal', 'skip-me'], ['Spec sheet', '/uploads/spec.pdf']],
  line_level_discount_allocations: [{discount_application: {title: '10% off'}, amount: 10000}],
  fulfillment: {
    created_at: '2026-12-01T12:00:00Z',
    tracking_url: 'https://track.example/1Z999',
    tracking_company: 'UPS',
    tracking_number: '1Z999',
  },
  unit_price_measurement: null,
};
const LINE_UNIT = {
  key: 'def456',
  title: 'Body-safe lube 100 g',
  url: '/products/lube-100g',
  sku: 'LUBE-100',
  quantity: 1,
  original_price: 1500,
  final_price: 1500,
  original_line_price: 1500,
  final_line_price: 1500,
  variant: {title: 'Default Title'},
  product: {has_only_default_variant: true},
  selling_plan_allocation: {selling_plan: {name: 'Subscribe monthly'}},
  properties: [],
  line_level_discount_allocations: [],
  fulfillment: null,
  unit_price: 1500,
  unit_price_measurement: {reference_value: 100, reference_unit: 'g'},
};
const LINE_PLAIN = {
  key: 'ghi789',
  title: 'Gift card',
  url: '',
  sku: '',
  quantity: 1,
  original_price: 5000,
  final_price: 5000,
  original_line_price: 5000,
  final_line_price: 5000,
  variant: {title: 'Default Title'},
  product: {has_only_default_variant: true},
  selling_plan_allocation: null,
  properties: [],
  line_level_discount_allocations: [],
  fulfillment: null,
  unit_price_measurement: null,
};

const ORDER_FULL = {
  name: '#1003',
  created_at: '2026-11-30T12:00:00Z',
  cancelled: false,
  line_items: [LINE_FULL, LINE_UNIT],
  cart_level_discount_applications: [{title: 'Welcome deal', total_allocated_amount: 2000}],
  shipping_methods: [{title: 'Standard', price: 800}],
  tax_lines: [{title: 'VAT', rate: 0.21, price: 25200}],
  total_duties: 500,
  total_refunded_amount: 0,
  line_items_subtotal_price: 121500,
  total_net_amount: 148000,
  financial_status_label: 'Paid',
  fulfillment_status_label: 'Fulfilled',
  billing_address: address('Ana'),
  shipping_address: address('Ana'),
};
const ORDER_CANCELLED = {
  name: '#1002',
  created_at: '2026-10-02T12:00:00Z',
  cancelled: true,
  cancelled_at: '2026-10-05T12:00:00Z',
  cancel_reason_label: 'Fraud',
  line_items: [LINE_PLAIN],
  cart_level_discount_applications: [],
  shipping_methods: [{title: 'Standard', price: 0}],
  tax_lines: [],
  total_duties: null,
  total_refunded_amount: 5000,
  line_items_subtotal_price: 5000,
  total_net_amount: 0,
  financial_status_label: 'Refunded',
  fulfillment_status_label: 'Unfulfilled',
  billing_address: address('Luis'),
  shipping_address: null,
};

const read = (file) => fs.readFileSync(path.join(process.cwd(), file), 'utf8');
const schemaOf = (source) => JSON.parse(source.match(/\{% schema %\}([\s\S]*)\{% endschema %\}/)[1]);

export default async ({engine}) => {
  // Shopify {% style %} renders its body inside a <style> element.
  engine.registerTag('style', {
    parse(_token, remaining) {
      this.templates = [];
      const stream = this.liquid.parser.parseStream(remaining);
      stream
        .on('tag:endstyle', () => stream.stop())
        .on('template', (tpl) => this.templates.push(tpl))
        .on('end', () => {
          throw new Error('style: missing endstyle');
        });
      stream.start();
    },
    *render(ctx, emitter) {
      emitter.write('<style>');
      yield this.liquid.renderer.renderTemplates(this.templates, ctx, emitter);
      emitter.write('</style>');
    },
  });
  engine.registerTag('endstyle', {parse() {}, *render() {}});

  engine.registerFilter('time_tag', (date) => `<time datetime="${date}">${date}</time>`);
  engine.registerFilter('money', (cents) => `$${(Number(cents) / 100).toFixed(2)}`);
  engine.registerFilter('money_with_currency', (cents) => `$${(Number(cents) / 100).toFixed(2)} CAD`);
  engine.registerFilter('format_address', (a) =>
    a ? `<p>${a.first_name} ${a.last_name}<br>${a.address1}<br>${a.city} ${a.province} ${a.zip}<br>${a.country}</p>` : '',
  );
  engine.registerFilter('inline_asset_content', (file) => read(path.join('assets', file)).trim());
  // The preview pane is a data: snapshot: external links never load, so the kept sheet is inlined below instead.
  engine.registerFilter('stylesheet_tag', () => '');

  const source = read('sections/main-order.liquid');

  // Schema unchanged: saved settings keep working. customer.css is gone; component-price.css stays for
  // .regular-price / .unit-price. The unit-price snippet render stays with its accessibility label hidden.
  assert.deepEqual(schemaOf(source).settings.filter((x) => x.id).map((x) => x.id), ['padding_top', 'padding_bottom'], 'schema');
  assert.doesNotMatch(source, /'customer\.css'|<style\b|class="[^"]*(?<![\w:-])(?:visually-hidden)(?=[\s"])/, 'Dawn customer sheet / classes');
  assert.match(source, /\{\{ 'component-price\.css' \| asset_url \| stylesheet_tag \}\}/, 'component-price.css kept');
  assert.match(source, /\{% render 'unit-price',[\s\S]*?hide_accessibility_label: true[\s\S]*?%\}/, 'unit-price snippet with hidden label');
  assert.match(source, /<div class="plt-container plt-section-stack section-\{\{ section\.id \}\}-padding">/);

  // The unit-price snippet's doc block carries example {% render %} tags the harness engine cannot resolve, so the
  // render is stubbed with the snippet's own output shape; the real call is asserted above.
  const liquid = source
    .replace(/\{% schema %\}[\s\S]*/, '')
    .replace(
      /\{% render 'unit-price'[\s\S]*?%\}/,
      '<small class="unit-price caption"><span class="price-item price-item--last">$15.00 / 100g</span></small>',
    );

  const render = (ctx) =>
    engine.parseAndRender(liquid, {
      section: {id: 'order', settings: {padding_top: 36, padding_bottom: 36}},
      routes: {account_url: '/account'},
      ...ctx,
    });

  const html = {
    'order-full': await render({order: ORDER_FULL}),
    'order-cancelled': await render({order: ORDER_CANCELLED}),
  };
  for (const [id, rendered] of Object.entries(html)) {
    assert.doesNotMatch(rendered, LEGACY, `${id}: Dawn order class`);
    assert.match(rendered, /<header class="plt-section-header">\s*<h1 class="theme-headline-lg plt-section-header__title">/, `${id}: SectionHeader h1`);
  }
  // Whitespace collapsed and one space between tags, so the {%- -%} trimming does not matter.
  const flat = (id) => html[id].replace(/\s+/g, ' ').replace(/>\s*</g, '> <');

  let h = flat('order-full');
  assert.match(h, /<a href="\/account" class="d-link text-sm self-start">Return to Account details<\/a>/);
  assert.match(h, /<h2 class="theme-headline-sm m-0">Order #1003<\/h2>/);
  assert.match(h, /<div class="overflow-x-auto"> <table role="table" class="d-table border-collapse text-sm"> <caption class="sr-only"> Order #1003 <\/caption>/);
  for (const [col, label] of [['Product', 'Product'], ['Sku', 'SKU'], ['Price', 'Price'], ['Quantity', 'Quantity'], ['Total', 'Total']]) {
    assert.match(h, new RegExp(`<th id="Column${col}" scope="col" role="columnheader" class="text-(?:start|end)">${label}</th>`), `th Column${col}`);
  }
  // Line item with variant, properties (the _-prefixed one skipped, the /uploads/ one linked), discount, fulfillment.
  assert.match(h, /<td id="Rowabc123" headers="ColumnProduct" role="rowheader" scope="row" data-label="Product" >/);
  assert.match(h, /<a href="\/products\/the-inventory-snowboard" class="d-link">The Inventory Snowboard<\/a>/);
  assert.match(h, /<span>\s*154 cm\s*<\/span>/);
  assert.match(h, /<span>Color:<\/span> <span>Blue<\/span>/);
  assert.doesNotMatch(h, /skip-me/);
  assert.match(h, /<a href="\/uploads\/spec\.pdf" class="d-link">spec\.pdf<\/a>/);
  assert.match(h, /aria-label="Discount" class="mt-1 flex flex-col gap-1 text-sm"> <li> <span class="svg-wrapper size-4 align-middle me-1" aria-hidden="true"> <svg/);
  assert.match(h, /10% off \(-\$100\.00\)/);
  assert.match(h, /<a href="https:\/\/track\.example\/1Z999" class="d-link self-start">\s*Track shipment\s*<\/a>/);
  assert.match(h, /UPS#1Z999/);
  // Price cells: sale dl with .regular-price (component-price.css), unit price via the stubbed snippet render.
  assert.match(h, /<dd class="regular-price m-0"> <s>\$700\.00<\/s> <\/dd>/);
  assert.match(h, /<span>\$600\.00<\/span>/);
  assert.match(h, /<dd class="unit-price m-0"> <small class="unit-price caption"> <span class="price-item price-item--last">\$15\.00 \/ 100g<\/span> <\/small> <\/dd>/);
  // Selling plan on the second item.
  assert.match(h, /<span>\s*Subscribe monthly\s*<\/span>/);
  // tfoot contract.
  for (const row of ['RowSubtotal', 'RowDiscount', 'RowShipping', 'RowTax', 'RowDuties', 'RowTotal']) {
    assert.match(h, new RegExp(`id="${row}"`), `tfoot ${row}`);
  }
  assert.doesNotMatch(h, /RowTotalRefund/, 'no refund row when nothing was refunded');
  assert.match(h, /headers="RowTotal" role="cell" colspan="2" class="text-end whitespace-nowrap" data-label="Total">\s*\$1480\.00 CAD\s*<\/td>/);
  // Addresses.
  assert.match(h, /<h2 class="theme-headline-sm m-0">Billing Address<\/h2>/);
  assert.match(h, /<h2 class="theme-headline-sm m-0">Shipping Address<\/h2>/);
  assert.match(h, /<strong>Payment Status:<\/strong> Paid/);
  assert.match(h, /<div class="text-base"> <p>Ana Ruiz<br>101 Main Street/);

  h = flat('order-cancelled');
  assert.match(h, /<h2 class="theme-headline-sm m-0">Order #1002<\/h2>/);
  assert.match(h, /Cancelled on/);
  assert.match(h, /Fraud/);
  // No URL: plain paragraph instead of a link.
  assert.match(h, /<p class="m-0">Gift card<\/p>/);
  assert.match(h, /id="RowTotalRefund"/);
  assert.match(h, /-\$50\.00 CAD/);
  assert.doesNotMatch(h, /RowDiscount|RowTax|RowDuties/);

  // The kept price sheet, unlayered as the section's stylesheet_tag loads it in production.
  const priceCss = read('assets/component-price.css');

  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    <table id="probe-table" class="d-table"><thead><tr><th>x</th></tr></thead><tbody><tr><td>x</td></tr></tbody></table>
    <h1 id="probe-headline" class="theme-headline-lg">x</h1>
    <a id="probe-link" class="d-link" href="#">x</a>
  </div>
  <style>.co-case { border-bottom: 1px dashed #bbb; } .co-title { font: 600 13px system-ui; color: #555; margin: 4px 0; }</style>`;
  const section = (id, title, body) => `<section class="co-case" id="case-${id}"><p class="co-title">${title}</p>${body}</section>`;
  return [
    DAWN_ROOT,
    probes,
    `<style data-source="component-price.css">${priceCss}</style>`,
    section('order-full', 'Order #1003 with sale, unit price, discount, fulfillment, duties', html['order-full']),
    section('order-cancelled', 'Cancelled order #1002 with refund', html['order-cancelled']),
  ].join('\n');
};

export async function verify({root}) {
  // R31: the Dawn customer sheet is retired — the file is gone and nothing references it.
  assertRetiredAsset(root, 'customer.css');
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}});
      const pageErrors = [];
      page.on('pageerror', (error) => pageErrors.push(error.message));
      await page.goto(pathToFileURL(harnessOutPath(root, CASE)).href);

      const style = (sel, props) =>
        page.evaluate(
          ({s, p}) => {
            const cs = getComputedStyle(document.querySelector(s));
            return Object.fromEntries(p.map((k) => [k, cs[k]]));
          },
          {s: sel, p: props},
        );

      // DS anatomy: d-table, headline and d-link match the probes.
      const probeTh = await style('#probe-table th', ['paddingLeft', 'paddingTop']);
      const probeHeadline = await style('#probe-headline', ['fontFamily', 'fontSize', 'fontWeight']);
      const probeLink = await style('#probe-link', ['color']);
      assert.deepEqual(await style('#case-order-full th', ['paddingLeft', 'paddingTop']), probeTh, `${width}: DS table cells`);
      assert.equal((await style('#case-order-full table', ['borderCollapse'])).borderCollapse, 'collapse', `${width}: row rules drawn`);
      assert.deepEqual(await style('#case-order-full h1', ['fontFamily', 'fontSize', 'fontWeight']), probeHeadline, `${width}: DS headline`);
      assert.deepEqual(await style('#case-order-full td a.d-link', ['color']), probeLink, `${width}: DS link`);

      // The discount icon (icon-discount.svg carries only a viewBox): .svg-wrapper in the legacy base.css sizes the
      // svg to its box, and the size-4 utility sets the box — the rendered svg must actually fill it.
      const icon = await page.evaluate(() => {
        const svg = document.querySelector('#case-order-full .icon-discount');
        const r = svg.getBoundingClientRect();
        const box = svg.closest('span').getBoundingClientRect();
        return {svgW: r.width, svgH: r.height, boxW: box.width, boxH: box.height};
      });
      assert(icon.svgW > 0 && icon.svgH > 0, `${width}: discount icon rendered with a size`);
      assert(Math.abs(icon.svgW - icon.boxW) < 1 && Math.abs(icon.svgH - icon.boxH) < 1, `${width}: icon svg fills its wrapper (${JSON.stringify(icon)})`);

      // Legibility under Dawn's root scale (EX-4).
      const px = async (sel) => Number.parseFloat((await style(sel, ['fontSize'])).fontSize);
      for (const sel of ['#case-order-full th', '#case-order-full td', '#case-order-full td a.d-link', '#case-order-full .text-base']) {
        assert((await px(sel)) >= 14, `${width}: ${sel} text ≥ 14 px`);
      }

      // Geometry: the table scrolls inside its own wrapper on phones; addresses stack on phones and sit side by side
      // on desktop; no horizontal page overflow.
      const geometry = await page.evaluate(() => {
        const box = (el) => el.getBoundingClientRect();
        const wrapper = document.querySelector('#case-order-full .overflow-x-auto');
        const blocks = [...document.querySelectorAll('#case-order-full .lg\\:flex-row > div')];
        return {
          wrapperRight: box(wrapper).right,
          wrapperScrolls: wrapper.scrollWidth > wrapper.clientWidth,
          billingRight: box(blocks[0]).right,
          shippingLeft: box(blocks[1]).left,
          billingBottom: box(blocks[0]).bottom,
          shippingTop: box(blocks[1]).top,
        };
      });
      assert(geometry.wrapperRight <= width + 2, `${width}: the table scrolls inside its wrapper`);
      if (width >= 1024) {
        assert(geometry.billingRight <= geometry.shippingLeft, `${width}: addresses side by side`);
      } else {
        assert(geometry.shippingTop >= geometry.billingBottom, `${width}: addresses stacked`);
        assert(geometry.wrapperScrolls, `${width}: the 5-column table scrolls on phones`);
      }
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 2),
        `${width}: horizontal overflow`,
      );
      assert.deepEqual(pageErrors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
}
