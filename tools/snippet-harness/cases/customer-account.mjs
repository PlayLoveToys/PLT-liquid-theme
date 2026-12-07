// WP-09 (C71): the classic customer account page and address book on DS primitives — sections/main-account.liquid
// (SectionHeader, log out d-btn, order history in a daisyUI d-table, account details with a d-link) and
// sections/main-addresses.liquid (d-label + d-input / d-select fields, d-btn actions, saved addresses as d-card
// theme-bordered) in the DS containers; no customer.css and no Dawn field / select / svg-wrapper / visually-hidden /
// customer__title markup or icons.
//
// Renders the real sections (schema stripped) with fixtures for Shopify's form object, format_address,
// all_country_option_tags, time_tag and money_with_currency. Static checks: schema unchanged; form types; field names,
// ids, autocomplete and labels for the new and the edit forms; the customer.js hooks (data-customer-addresses,
// data-address, aria-expanded / aria-controls toggles, reset cancel buttons, data-target / data-confirm-message delete
// buttons, data-address-country-select / data-form-id, AddressProvinceContainer*); the order table's ids, headers,
// roles, data-label and link aria-label; routes; pagination on the shared DS snippet; empty order history. Browser
// checks at 375 and 1440 px with Dawn base.css in the legacy layer, the Dawn root scale and the EX-4 floors, running
// the real assets/customer.js against a Shopify.CountryProvinceSelector / postLink stub: add and edit forms hidden
// until their toggle is expanded, cancel hides them again, each edit button opens only its own form, delete confirms
// and posts _method=delete to the address URL, provinces shown only for a country with provinces; DS input, select,
// button, card, table and headline styles equal DS probes; text legibility; inputs fill the form column; account
// columns side by side on desktop and stacked on phones; no horizontal page overflow (the order table scrolls inside
// its own wrapper on phones).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {Value} from 'liquidjs';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

const CASE = 'customer-account';

const LEGACY =
  /class="[^"]*(?<![\w:-])(?:customer|account|addresses|order-history|customer__title|field[\w-]*|select|select__[\w-]+|form__[\w-]+|svg-wrapper|visually-hidden|hidden|button|button--[\w-]+|link|underlined-link|page-width|h[0-6])(?=[\s"])/;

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

const COUNTRIES =
  `<option value="---" data-provinces="[]">---</option>` +
  `<option value="Canada" data-provinces='[["Ontario","Ontario"],["Quebec","Québec"]]'>Canada</option>` +
  `<option value="Spain" data-provinces="[]">Spain</option>`;

const address = (id, first, extra = {}) => ({
  id,
  url: `/account/addresses/${id}`,
  first_name: first,
  last_name: 'Ruiz',
  company: '',
  address1: `${id} Main Street`,
  address2: '',
  city: 'Toronto',
  country: 'Canada',
  province: 'Ontario',
  zip: 'M5V 1A1',
  phone: '+1 555 0100',
  ...extra,
});
const ADDRESSES = [address(101, 'Ana', {default: true}), address(202, 'Luis', {country: 'Spain', province: ''})];
const NEW_ADDRESS = {id: 'new', ...Object.fromEntries(Object.keys(address(0, '')).filter((k) => k !== 'id' && k !== 'url').map((k) => [k, '']))};

const ORDERS = [
  {name: '#1003', customer_url: '/account/orders/abc3', created_at: '2026-11-30', financial_status_label: 'Paid', fulfillment_status_label: 'Unfulfilled', total_net_amount: 12999},
  {name: '#1002', customer_url: '/account/orders/abc2', created_at: '2026-10-02', financial_status_label: 'Partially refunded', fulfillment_status_label: 'Fulfilled', total_net_amount: 4550},
  {name: '#1001', customer_url: '/account/orders/abc1', created_at: '2026-09-15', financial_status_label: 'Paid', fulfillment_status_label: 'Fulfilled', total_net_amount: 89900},
];
const PAGINATE_2 = {
  current_page: 1,
  pages: 2,
  parts: [{title: '1', is_link: false}, {title: '2', is_link: true, url: '?page=2'}],
  previous: {is_link: false},
  next: {is_link: true, url: '?page=2'},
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

  // Shopify {% form 'customer_address', <address>, attr: value %}: the form object is the address (id `new` for
  // customer.new_address) and set_as_default_checkbox is Shopify's own checkbox markup.
  engine.registerTag('form', {
    parse(tagToken, remainTokens) {
      const [type, object, ...rest] = tagToken.args.split(',').map((s) => s.trim());
      this.type = type.replace(/'/g, '');
      this.object = new Value(object, this.liquid);
      this.attrs = Object.fromEntries(rest.map((pair) => pair.split(':').map((s) => s.trim().replace(/'/g, ''))));
      this.templates = [];
      const stream = this.liquid.parser.parseStream(remainTokens);
      stream
        .on('tag:endform', () => stream.stop())
        .on('template', (tpl) => this.templates.push(tpl))
        .on('end', () => {
          throw new Error('form: missing endform');
        });
      stream.start();
    },
    *render(ctx, emitter) {
      const obj = yield this.object.value(ctx, false);
      const form = {
        ...obj,
        set_as_default_checkbox: `<input type="checkbox" id="address_default_address_${obj.id}" name="address[default]" value="1"${obj.default ? ' checked' : ''}>`,
      };
      const attrs = Object.entries(this.attrs).map(([k, v]) => ` ${k}="${v}"`).join('');
      const action = obj.id === 'new' ? '/account/addresses' : `/account/addresses/${obj.id}`;
      emitter.write(`<form method="post" action="${action}" accept-charset="UTF-8" data-form-type="${this.type}"${attrs}>`);
      emitter.write(`<input type="hidden" name="form_type" value="${this.type}">`);
      ctx.push({form});
      yield this.liquid.renderer.renderTemplates(this.templates, ctx, emitter);
      ctx.pop();
      emitter.write('</form>');
    },
  });
  engine.registerTag('endform', {parse() {}, *render() {}});
  engine.registerFilter('format_address', (a) =>
    a ? `<p>${a.first_name} ${a.last_name}<br>${a.address1}<br>${a.city} ${a.province} ${a.zip}<br>${a.country}</p>` : '',
  );
  engine.registerFilter('time_tag', (date) => `<time datetime="${date}T12:00:00Z">${date}</time>`);
  engine.registerFilter('money_with_currency', (cents) => `$${(Number(cents) / 100).toFixed(2)} CAD`);

  const sources = {account: read('sections/main-account.liquid'), addresses: read('sections/main-addresses.liquid')};

  // Schema unchanged: saved settings keep working.
  for (const [s, src] of Object.entries(sources)) {
    assert.deepEqual(schemaOf(src).settings.filter((x) => x.id).map((x) => x.id), ['padding_top', 'padding_bottom'], `${s} schema`);
    assert.doesNotMatch(src, /'customer\.css'|<style\b|icon-(?:account|caret)\.svg|inline_asset_content|placeholder=/, `${s}: Dawn sheet, icons or placeholder labels`);
  }
  assert.match(sources.account, /<div class="plt-container plt-section-stack section-\{\{ section\.id \}\}-padding">/);
  assert.match(sources.account, /\{% paginate customer\.orders by 20 %\}/);
  assert.match(sources.addresses, /\{%- paginate customer\.addresses by 5 -%\}/);
  assert.match(sources.addresses, /class="plt-container plt-container--narrow plt-section-stack section-\{\{ section\.id \}\}-padding"\s+data-customer-addresses/);
  assert.match(
    sources.addresses,
    /\{%- form 'customer_address', customer\.new_address, aria-labelledBy: 'AddressNewHeading', class: 'flex flex-col gap-4' -%\}/,
  );
  assert.match(sources.addresses, /\{%- form 'customer_address', address, class: 'flex flex-col gap-4' -%\}/);
  assert.match(sources.addresses, /<script src="\{\{ 'customer\.js' \| asset_url \}\}" defer><\/script>/);
  assert.match(sources.addresses, /typeof CustomerAddresses !== 'undefined' && new CustomerAddresses\(\);/);

  const render = async (s, id, ctx) =>
    engine.parseAndRender(sources[s].replace(/\{% schema %\}[\s\S]*/, ''), {
      section: {id, settings: {padding_top: 36, padding_bottom: 36}},
      routes: {account_url: '/account', account_logout_url: '/account/logout', account_addresses_url: '/account/addresses'},
      all_country_option_tags: COUNTRIES,
      ...ctx,
    });

  const html = {
    'account-orders': await render('account', 'account-orders', {
      customer: {orders: ORDERS, default_address: ADDRESSES[0], addresses_count: 2},
      paginate: PAGINATE_2,
    }),
    'account-empty': await render('account', 'account-empty', {
      customer: {orders: [], default_address: null, addresses_count: 0},
      paginate: {pages: 1, parts: []},
    }),
    addresses: await render('addresses', 'addresses', {
      customer: {addresses: ADDRESSES, default_address: ADDRESSES[0], new_address: NEW_ADDRESS},
      paginate: {pages: 1, parts: []},
    }),
  };
  for (const [id, rendered] of Object.entries(html)) {
    assert.doesNotMatch(rendered, LEGACY, `${id}: Dawn customer / field / select class`);
    assert.match(rendered, /<header class="plt-section-header">\s*<h1 class="theme-headline-lg plt-section-header__title">/, `${id}: SectionHeader h1`);
  }
  // Whitespace collapsed and one space between tags, so the {%- -%} trimming does not matter.
  const flat = (id) => html[id].replace(/\s+/g, ' ').replace(/>\s*</g, '> <');

  // Account: log out, order table contract, details and pagination.
  let h = flat('account-orders');
  assert.match(h, /<a href="\/account\/logout" class="d-btn d-btn-outline theme-label-bold self-start"> Log out <\/a>/);
  assert.match(h, /<div class="overflow-x-auto"> <table role="table" class="d-table border-collapse text-sm"> <caption class="sr-only"> Order history <\/caption>/);
  for (const [col, label] of [['Order', 'Order'], ['Date', 'Date'], ['Payment', 'Payment status'], ['Fulfillment', 'Fulfillment status']]) {
    assert.match(h, new RegExp(`<th id="Column${col}" scope="col" role="columnheader" class="text-start"> ${label} </th>`), `th ${col}`);
  }
  assert.match(h, /<th id="ColumnTotal" scope="col" role="columnheader" class="text-end"> Total <\/th>/);
  assert.equal((h.match(/<tr role="row">/g) ?? []).length, 4, 'header + 3 orders');
  assert.match(
    h,
    /<td id="RowOrder" role="cell" headers="ColumnOrder" data-label="Order" > <a href="\/account\/orders\/abc3" class="d-link font-bold" aria-label="Order number #1003" > #1003 <\/a> <\/td>/,
  );
  assert.match(h, /<td headers="RowOrder ColumnDate" role="cell" data-label="Date"> <time datetime="2026-11-30T12:00:00Z">2026-11-30<\/time> <\/td>/);
  assert.match(h, /<td headers="RowOrder ColumnPayment" role="cell" data-label="Payment status" > Partially refunded <\/td>/);
  assert.match(h, /<td headers="RowOrder ColumnFulfillment" role="cell" data-label="Fulfillment status" > Unfulfilled <\/td>/);
  assert.match(h, /<td headers="RowOrder ColumnTotal" role="cell" class="text-end whitespace-nowrap" data-label="Total" > \$899\.00 CAD <\/td>/);
  assert.match(h, /<h2 class="theme-headline-sm m-0">Account details<\/h2> <div class="text-base"> <p>Ana Ruiz<br>101 Main Street/);
  assert.match(h, /<a href="\/account\/addresses" class="d-link text-sm self-start"> View addresses \(2\) <\/a>/);
  assert.match(h, /plt-pagination/, 'pagination on the shared DS snippet');
  h = flat('account-empty');
  assert.match(h, /<p class="text-base m-0">You haven't placed any orders yet\.<\/p>/);
  assert.doesNotMatch(h, /<table|plt-pagination/);

  // Addresses: customer.js hooks and Shopify form fields.
  h = flat('addresses');
  assert.match(h, /data-customer-addresses >/);
  assert.match(h, /<a href="\/account" class="d-link text-sm self-start"> Return to Account details <\/a>/);
  assert.match(
    h,
    /<div data-address class="flex flex-col gap-4"> <button type="button" class="peer d-btn d-btn-primary theme-label-bold self-start" aria-expanded="false" aria-controls="AddAddress" > Add a new address <\/button> <div id="AddAddress" class="flex flex-col gap-4 text-base peer-not-aria-expanded:hidden"> <h2 id="AddressNewHeading" class="theme-headline-sm m-0">Add a new address<\/h2> ?<form method="post" action="\/account\/addresses" accept-charset="UTF-8" data-form-type="customer_address" aria-labelledBy="AddressNewHeading" class="flex flex-col gap-4">/,
  );
  assert.equal((h.match(/<li data-address class="d-card theme-bordered">/g) ?? []).length, 2);
  assert.match(h, /<h2 class="theme-headline-sm m-0 w-full">Default<\/h2> <div class="text-base w-full"> <p>Ana Ruiz/);
  assert.equal((h.match(/>Default<\/h2>/g) ?? []).length, 1, 'only the default address gets the heading');
  assert.match(
    h,
    /<button type="button" id="EditFormButton_202" class="peer d-btn d-btn-outline theme-label-bold" aria-label="Edit address 2" aria-controls="EditAddress_202" aria-expanded="false" data-address-id="202" >/,
  );
  assert.match(
    h,
    /<button type="button" class="d-btn d-btn-outline theme-label-bold" aria-label="Delete 1" data-target="\/account\/addresses\/101" data-confirm-message="Are you sure you wish to delete this address\?" >/,
  );
  assert.match(h, /<div id="EditAddress_101" class="flex flex-col gap-4 w-full peer-not-aria-expanded:hidden"> <h2 class="theme-headline-sm m-0">Edit address<\/h2>/);
  const FIELDS = [
    ['FirstName', 'first_name', 'text', 'given-name'],
    ['LastName', 'last_name', 'text', 'family-name'],
    ['Company', 'company', 'text', 'organization'],
    ['Address1', 'address1', 'text', 'address-line1'],
    ['Address2', 'address2', 'text', 'address-line2'],
    ['City', 'city', 'text', 'address-level2'],
    ['Zip', 'zip', 'text', 'postal-code'],
    ['Phone', 'phone', 'tel', 'tel'],
  ];
  for (const [sfx, form] of [['New', NEW_ADDRESS], ['_101', ADDRESSES[0]], ['_202', ADDRESSES[1]]]) {
    for (const [field, name, type, ac] of FIELDS) {
      const extra = field === 'Zip' ? ' autocapitalize="characters"' : '';
      assert.match(
        h,
        new RegExp(
          `<label class="d-label" for="Address${field}${sfx}">[^<]+</label> <input type="${type}" id="Address${field}${sfx}" name="address\\[${name}\\]" class="d-input box-border w-full text-base" value="${form[name].replace(/[+.]/g, '\\$&')}"${extra} autocomplete="${ac}" >`,
        ),
        `${sfx} ${field}`,
      );
    }
    const countryHooks = sfx === 'New' ? '' : ` data-address-country-select data-default="${form.country}" data-form-id="${form.id}"`;
    assert.match(
      h,
      new RegExp(
        `<label class="d-label" for="AddressCountry${sfx}">Country/region</label> <select id="AddressCountry${sfx}" name="address\\[country\\]" class="d-select box-border w-full text-base"${countryHooks || ` data-default="${form.country}"`} autocomplete="country" > <option`,
      ),
      `${sfx} country`,
    );
    assert.match(
      h,
      new RegExp(
        `<div id="AddressProvinceContainer${sfx}" class="flex flex-col gap-1" style="display: none"> <label class="d-label" for="AddressProvince${sfx}">Province</label> <select id="AddressProvince${sfx}" name="address\\[province\\]" class="d-select box-border w-full text-base" data-default="${form.province}" autocomplete="address-level1" > ?</select>`,
      ),
      `${sfx} province`,
    );
    const cb = sfx === 'New' ? 'new' : sfx.slice(1);
    assert.match(
      h,
      new RegExp(`<div class="flex items-center gap-2 accent-primary"> <input type="checkbox" id="address_default_address_${cb}" name="address\\[default\\]" value="1"[^>]*> <label class="d-label text-sm" for="address_default_address_${cb}">`),
      `${sfx} default checkbox`,
    );
  }
  assert.equal((h.match(/<button class="d-btn d-btn-primary theme-label-bold">Add address<\/button>/g) ?? []).length, 1);
  assert.equal((h.match(/<button class="d-btn d-btn-primary theme-label-bold">Update address<\/button>/g) ?? []).length, 2);
  assert.equal((h.match(/<button type="reset" class="d-btn d-btn-outline theme-label-bold"> Cancel <\/button>/g) ?? []).length, 3);
  assert.doesNotMatch(h, /plt-pagination/, 'no pagination on one page');

  // Run the real customer.js inline (the page is a file snapshot), against a Shopify stub.
  const customerJs = read('assets/customer.js').replace(/<\/script/g, '<\\/script');
  const shopifyStub = `<script>
    window.__posted = [];
    window.__selectors = [];
    window.Shopify = {
      postLink: (url, opts) => window.__posted.push({url, opts}),
      // Same contract as Shopify's shopify_common.js: fill the province select from data-provinces and show the
      // container (style.display = '') or hide it (style.display = 'none').
      CountryProvinceSelector: function (countryId, provinceId, options) {
        const country = document.getElementById(countryId);
        const province = document.getElementById(provinceId);
        const container = document.getElementById(options.hideElement);
        window.__selectors.push([countryId, provinceId, options.hideElement, !!country, !!province, !!container]);
        const update = () => {
          const provinces = JSON.parse(country.options[country.selectedIndex].getAttribute('data-provinces') || '[]');
          province.innerHTML = provinces.map(([v, l]) => '<option value="' + v + '">' + l + '</option>').join('');
          container.style.display = provinces.length ? '' : 'none';
        };
        if (country.dataset.default) country.value = country.dataset.default;
        country.addEventListener('change', update);
        update();
      },
    };
  </script>`;
  const addresses = html.addresses.replace(/<script src="[^"]*customer\.js" defer><\/script>/, `${shopifyStub}<script>${customerJs}</script>`);

  const probes = `<div aria-hidden="true" style="position:absolute;left:-9999px">
    <input id="probe-input" class="d-input">
    <select id="probe-select" class="d-select"><option>x</option></select>
    <button id="probe-btn" class="d-btn d-btn-primary theme-label-bold">x</button>
    <button id="probe-outline" class="d-btn d-btn-outline theme-label-bold">x</button>
    <div id="probe-card" class="d-card theme-bordered">x</div>
    <table id="probe-table" class="d-table"><thead><tr><th>x</th></tr></thead><tbody><tr><td>x</td></tr></tbody></table>
    <h1 id="probe-headline" class="theme-headline-lg">x</h1>
  </div>
  <style>.ca-case { border-bottom: 1px dashed #bbb; } .ca-title { font: 600 13px system-ui; color: #555; margin: 4px 0; }</style>`;
  const section = (id, title, body) => `<section class="ca-case" id="case-${id}"><p class="ca-title">${title}</p>${body}</section>`;
  return [
    DAWN_ROOT,
    probes,
    section('account-orders', 'Account with orders, default address and two pages', html['account-orders']),
    section('account-empty', 'Account without orders or address', html['account-empty']),
    section('addresses', 'Address book with two addresses (one default)', addresses),
  ].join('\n');
};

export async function verify({root}) {
  const {chromium} = await import('playwright');
  const browser = await chromium.launch({headless: true});
  try {
    for (const width of [375, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 900}});
      const pageErrors = [];
      page.on('pageerror', (error) => pageErrors.push(error.message));
      page.on('dialog', (dialog) => dialog.accept());
      await page.goto(pathToFileURL(harnessOutPath(root, CASE)).href);
      await page.waitForFunction(() => window.__selectors.length === 3);

      const shown = (sel) => page.evaluate((s) => document.querySelector(s).checkVisibility(), sel);
      const expanded = (sel) => page.evaluate((s) => document.querySelector(s).getAttribute('aria-expanded'), sel);
      const style = (sel, props) =>
        page.evaluate(
          ({s, p}) => {
            const cs = getComputedStyle(document.querySelector(s));
            return Object.fromEntries(p.map((k) => [k, cs[k]]));
          },
          {s: sel, p: props},
        );

      // customer.js wiring: CountryProvinceSelector for the new form and each address form.
      assert.deepEqual(await page.evaluate(() => window.__selectors), [
        ['AddressCountryNew', 'AddressProvinceNew', 'AddressProvinceContainerNew', true, true, true],
        ['AddressCountry_101', 'AddressProvince_101', 'AddressProvinceContainer_101', true, true, true],
        ['AddressCountry_202', 'AddressProvince_202', 'AddressProvinceContainer_202', true, true, true],
      ]);

      // Add form: hidden until expanded; cancel (reset) hides it again.
      assert.equal(await shown('#AddAddress'), false, `${width}: add form hidden`);
      await page.click('button[aria-controls="AddAddress"]');
      assert.equal(await expanded('button[aria-controls="AddAddress"]'), 'true');
      assert.equal(await shown('#AddAddress'), true, `${width}: add form shown`);
      assert.equal(await shown('#EditAddress_101'), false, `${width}: edit forms stay hidden`);
      // Provinces: none for the default country of the new form, shown for Canada, hidden again for Spain.
      assert.equal(await shown('#AddressProvinceContainerNew'), false, `${width}: no provinces for ---`);
      await page.selectOption('#AddressCountryNew', 'Canada');
      assert.equal(await shown('#AddressProvinceContainerNew'), true, `${width}: provinces for Canada`);
      assert.equal(await page.locator('#AddressProvinceNew option').count(), 2);
      await page.selectOption('#AddressCountryNew', 'Spain');
      assert.equal(await shown('#AddressProvinceContainerNew'), false, `${width}: no provinces for Spain`);
      await page.fill('#AddressFirstNameNew', 'Eva');
      await page.click('#AddAddress button[type="reset"]');
      assert.equal(await expanded('button[aria-controls="AddAddress"]'), 'false');
      assert.equal(await shown('#AddAddress'), false, `${width}: cancel hides the add form`);
      assert.equal(await page.inputValue('#AddressFirstNameNew'), '', 'cancel resets the form');

      // Edit: each button opens only its own form.
      await page.click('#EditFormButton_202');
      assert.equal(await shown('#EditAddress_202'), true, `${width}: edit form 2 shown`);
      assert.equal(await shown('#EditAddress_101'), false, `${width}: edit form 1 hidden`);
      assert.equal(await shown('#AddressProvinceContainer_101'), false, 'hidden with its form');
      await page.click('#EditFormButton_101');
      assert.equal(await shown('#AddressProvinceContainer_101'), true, `${width}: Canada address shows provinces`);
      assert.equal(await page.inputValue('#AddressProvince_101'), 'Ontario');
      assert.equal(await shown('#AddressProvinceContainer_202'), false, `${width}: Spain address hides provinces`);
      assert.equal(await page.isChecked('#address_default_address_101'), true);
      assert.equal(await page.isChecked('#address_default_address_202'), false);

      // Delete: confirm, then Shopify.postLink with _method=delete.
      await page.click('button[data-target="/account/addresses/202"]');
      assert.deepEqual(await page.evaluate(() => window.__posted), [
        {url: '/account/addresses/202', opts: {parameters: {_method: 'delete'}}},
      ]);

      // DS controls.
      const field = ['borderTopWidth', 'borderTopColor', 'borderTopLeftRadius', 'backgroundColor'];
      const probeInput = await style('#probe-input', field);
      const probeSelect = await style('#probe-select', [...field, 'backgroundImage']);
      const button = ['backgroundColor', 'color', 'borderTopLeftRadius', 'fontFamily', 'fontWeight'];
      const probeBtn = await style('#probe-btn', button);
      const probeOutline = await style('#probe-outline', ['backgroundColor', 'borderTopColor', 'color']);
      const card = ['borderTopWidth', 'borderTopColor', 'borderTopLeftRadius', 'boxShadow'];
      const probeCard = await style('#probe-card', card);
      const probeTh = await style('#probe-table th', ['paddingLeft', 'paddingTop']);
      const probeHeadline = await style('#probe-headline', ['fontFamily', 'fontSize', 'fontWeight']);

      for (const sel of ['#AddressFirstNameNew', '#AddressZip_101', '#AddressPhone_202']) {
        assert.deepEqual(await style(sel, field), probeInput, `${width}: DS input ${sel}`);
      }
      for (const sel of ['#AddressCountryNew', '#AddressCountry_101', '#AddressProvince_101']) {
        assert.deepEqual(await style(sel, [...field, 'backgroundImage']), probeSelect, `${width}: DS select ${sel}`);
      }
      assert.deepEqual(await style('#EditAddress_202 button:not([type])', button), probeBtn, `${width}: DS primary button`);
      // A control the pointer never touched (clicked buttons keep a hover / transition state).
      assert.deepEqual(
        await style('button[data-target="/account/addresses/101"]', ['backgroundColor', 'borderTopColor', 'color']),
        probeOutline,
        `${width}: DS outline button`,
      );
      assert.deepEqual(await style('#case-account-orders a[href="/account/logout"]', ['backgroundColor', 'borderTopColor', 'color']), probeOutline, `${width}: DS log out button`);
      assert.deepEqual(await style('li[data-address]', card), probeCard, `${width}: DS card`);
      assert.deepEqual(await style('#case-account-orders th', ['paddingLeft', 'paddingTop']), probeTh, `${width}: DS table cells`);
      assert.equal((await style('#case-account-orders table', ['borderCollapse'])).borderCollapse, 'collapse', 'row rules drawn');
      for (const sel of ['#case-account-orders h1', '#case-addresses h1']) {
        assert.deepEqual(await style(sel, ['fontFamily', 'fontSize', 'fontWeight']), probeHeadline, `${width}: DS headline ${sel}`);
      }

      // Legibility under Dawn's root scale (EX-4).
      const px = async (sel) => Number.parseFloat((await style(sel, ['fontSize'])).fontSize);
      for (const sel of ['#AddressFirstNameNew', '#AddressCountry_101', '#case-account-orders .text-base p', 'li[data-address] .text-base p']) {
        assert((await px(sel)) >= 16, `${width}: ${sel} text ≥ 16 px`);
      }
      for (const sel of [
        '#case-account-orders th',
        '#case-account-orders td',
        '#case-account-orders td a',
        '#case-account-orders a[href="/account/addresses"]',
        '#case-account-orders a[href="/account/logout"]',
        '#case-addresses a[href="/account"]',
        'label[for="AddressFirstName_101"]',
        'label[for="address_default_address_101"]',
        '#EditFormButton_101',
        'button[aria-controls="AddAddress"]',
      ]) {
        assert((await px(sel)) >= 14, `${width}: ${sel} text ≥ 14 px`);
      }

      // Geometry: fields fill the form column; account columns; no page overflow.
      const geometry = await page.evaluate(() => {
        const box = (el) => el.getBoundingClientRect();
        const form = document.querySelector('#EditAddress_101 form');
        const orders = document.querySelector('#case-account-orders table').closest('.lg\\:flex-1');
        const details = document.querySelector('#case-account-orders .lg\\:w-1\\/3');
        const wrapper = document.querySelector('#case-account-orders .overflow-x-auto');
        return {
          formWidth: box(form).width,
          inputWidth: box(form.querySelector('#AddressCity_101')).width,
          selectWidth: box(form.querySelector('#AddressCountry_101')).width,
          labelGap: box(form.querySelector('#AddressCity_101')).top - box(form.querySelector('label[for="AddressCity_101"]')).bottom,
          narrow: box(document.querySelector('[data-customer-addresses]')).width,
          ordersRight: box(orders).right,
          ordersBottom: box(orders).bottom,
          detailsLeft: box(details).left,
          detailsTop: box(details).top,
          wrapperOverflow: wrapper.scrollWidth > wrapper.clientWidth,
          wrapperRight: box(wrapper).right,
        };
      });
      assert(Math.abs(geometry.inputWidth - geometry.formWidth) < 1, `${width}: input fills the form column`);
      assert(Math.abs(geometry.selectWidth - geometry.formWidth) < 1, `${width}: select fills the form column`);
      assert(geometry.labelGap >= 0, `${width}: label above its input`);
      assert(geometry.narrow <= Math.min(width, 48 * 16) + 1 && geometry.narrow < width, `${width}: narrow container ${geometry.narrow}`);
      if (width >= 1024) {
        assert(geometry.detailsLeft >= geometry.ordersRight, `${width}: details beside the orders`);
        assert.equal(geometry.wrapperOverflow, false, `${width}: the table fits`);
      } else {
        assert(geometry.detailsTop >= geometry.ordersBottom, `${width}: details below the orders`);
        assert(geometry.wrapperRight <= width, `${width}: the table scrolls inside its wrapper`);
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
