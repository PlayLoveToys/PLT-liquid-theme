import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

export default async ({engine}) => {
  engine.registerFilter('inline_asset_content', () => '<svg aria-hidden="true"></svg>');
  engine.registerFilter('payment_button', () => '<div class="shopify-payment-button" data-harness-payment>Express checkout</div>');
  const available = {id: 101, available: true, inventory_management: 'shopify', inventory_policy: 'deny', inventory_quantity: 10, quantity_rule: {min:1}};
  const cases = [
    {key:'available', variant:available, disabled:false},
    {key:'express', variant:available, express:true, disabled:false},
    {key:'soldout', variant:{...available,available:false}, disabled:true},
    {key:'minimum', variant:{...available,quantity_rule:{min:12}}, disabled:true},
    {key:'backorder', variant:{...available,inventory_policy:'continue',quantity_rule:{min:12}}, disabled:false},
    {key:'unavailable', variant:null, disabled:true},
    {key:'placeholder', placeholder:true, disabled:true},
  ];
  const html = [];
  for (const item of cases) {
    const product = item.placeholder ? null : {id:1, title:'Harness product', selected_or_first_available_variant:item.variant};
    const section = {id:item.key,settings:{}};
    const block = {settings:{show_dynamic_checkout:!!item.express,show_gift_card_recipient:false},shopify_attributes:'data-editor-block="purchase"'};
    const result = await engine.parseAndRender("{% render 'buy-buttons', product: product, block: block, section: section, product_form_id: form_id, section_id: section.id, show_pickup_availability: false %}",{product,section,block,form_id:'product-form-'+item.key});
    assert.match(result,/d-btn d-btn-block/);
    assert.doesNotMatch(result,/button--(?:primary|secondary|full-width)/);
    if(!item.placeholder){
      assert.match(result,/data-plt-product-error/);
      assert.match(result,/d-alert d-alert-error/);
      assert.match(result,/name="id"/);
      assert(result.includes('id="product-form-'+item.key+'"'),'form id must resolve from the Liquid context');
      assert.match(result,/data-type="add-to-cart-form"/);
      assert.match(result,/name="add"/);
      assert.match(result,/data-editor-block="purchase"/);
      assert.match(result,/aria-busy="false"/);
    }
    html.push('<section class="case" id="purchase-'+item.key+'">'+result+'</section>');
  }
  const css=fs.readFileSync(path.join(process.cwd(),'assets/section-main-product.css'),'utf8');
  return '<style>'+css+'</style>'+html.join('\n');
};

export async function verify({root}) {
  const {chromium}=await import('playwright');
  const browser=await chromium.launch({headless:true});
  try {
    for(const width of [375,1440]){
      const page=await browser.newPage({viewport:{width,height:1000}});
      await page.goto(pathToFileURL(harnessOutPath(root,'pdp-purchase-controls')).href);
      for(const key of ['soldout','minimum','unavailable','placeholder']) assert(await page.locator('#purchase-'+key+' button[name=add]').isDisabled(),key+' must be disabled');
      for(const key of ['available','express','backorder']) assert(await page.locator('#purchase-'+key+' button[name=add]').isEnabled(),key+' must be enabled');
      assert(await page.locator('#purchase-express button[name=add]').evaluate(el=>el.classList.contains('d-btn-outline')));
      assert(await page.locator('#purchase-express [data-harness-payment]').count()===1);
      assert(await page.locator('#purchase-available [data-plt-product-error]').isHidden());
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),'horizontal overflow');
      if(width===375){
        await page.evaluate(()=>{
          window.routes={cart_add_url:'/cart/add.js',cart_url:'/cart'};
          window.fetchConfig=()=>({headers:{'Content-Type':'application/json'},method:'POST'});
          window.PUB_SUB_EVENTS={cartError:'error',cartUpdate:'update'};
          window.publish=()=>Promise.resolve();
          window.CartPerformance={createStartingMarker:()=>null,measureFromMarker:()=>{},measure:(_n,fn)=>fn(),measureFromEvent:()=>{}};
          window.PltCartDrawerHost={getSectionsToRender:()=>[],renderContents:()=>{window.cartRenders++;}};
          window.cartRenders=0;window.cartRequests=[];
          window.fetch=(_url,config)=>{window.cartRequests.push([...config.body.entries()]);return new Promise(resolve=>{window.completeCart=(payload)=>resolve({json:()=>Promise.resolve(payload)});});};
          window.variantStrings={addToCart:'Add to cart'};
        });
        await page.addScriptTag({path:path.join(root,'assets/product-form.js')});
        const host=page.locator('#purchase-available product-form');
        const button=host.locator('button[name=add]');
        await button.click();
        await page.waitForFunction(()=>window.cartRequests.length===1);
        assert.equal(await button.getAttribute('aria-busy'),'true');
        assert(await host.locator('.loading__spinner').isVisible());
        assert.equal(await button.getAttribute('aria-disabled'),'true');
        await host.evaluate(el=>el.querySelector('form').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
        assert.equal(await page.evaluate(()=>window.cartRequests.length),1);
        assert.equal(await page.evaluate(()=>window.cartRequests[0].find(([k])=>k==='id')[1]),'101');
        await page.evaluate(()=>window.completeCart({status:422,description:'Inventory changed'}));
        await page.waitForFunction(()=>document.querySelector('#purchase-available button[name=add]').getAttribute('aria-busy')==='false');
        assert.equal(await host.locator('.product-form__error-message').innerText(),'Inventory changed');
        assert(await host.locator('[data-plt-product-error]').isVisible());
        assert(await host.locator('.loading__spinner').isHidden());
        await button.click();
        await page.waitForFunction(()=>window.cartRequests.length===2);
        await page.evaluate(()=>window.completeCart({id:101}));
        await page.waitForFunction(()=>window.cartRenders===1 && document.querySelector('#purchase-available button[name=add]').getAttribute('aria-busy')==='false');
        assert(await host.locator('[data-plt-product-error]').isHidden());
        assert.equal(await button.getAttribute('aria-disabled'),null);
      }
      await page.close();
    }
  } finally {await browser.close();}
}
