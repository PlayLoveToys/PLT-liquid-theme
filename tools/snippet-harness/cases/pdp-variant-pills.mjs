import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

export default async ({engine})=>{
  const section={id:'pill-test',settings:{}};
  const product={has_only_default_variant:false,options_with_values:[
    {position:1,name:'Size',values:[
      {id:11,name:'Small & compact',available:true,selected:true,product_url:'/products/demo'},
      {id:12,name:'Large',available:false,selected:false,product_url:'/products/demo'},
      {id:13,name:'Another product',available:true,selected:false,product_url:'/products/other'}
    ]},
    {position:2,name:'Material',values:[
      {id:21,name:'Steel',available:true,selected:true,product_url:'/products/demo'},
      {id:22,name:'Glass',available:true,selected:false,product_url:'/products/demo'}
    ]}
  ],selected_or_first_available_variant:{id:101,available:true}};
  const block={settings:{picker_type:'button',swatch_shape:'none'},shopify_attributes:'data-editor-block="variant"'};
  const html=await engine.parseAndRender("{% render 'product-variant-picker', product: product, block: block, product_form_id: form_id, section: section %}",{product,block,section,form_id:'product-form-pill-test'});
  assert.equal((html.match(/class="d-btn theme-label-bold"/g)||[]).length,5);
  assert.match(html,/aria-label="Small &amp; compact"/);
  assert.match(html,/data-option-value-id="12"/);
  assert.match(html,/data-product-url="\/products\/other"/);
  assert.equal((html.match(/form="product-form-pill-test"/g)||[]).length,5);
  assert.match(html,/id="pill-test-1-0"/);
  assert.match(html,/id="pill-test-2-1"/);
  assert.doesNotMatch(html,/product-form__input--pill/);
  const css=fs.readFileSync(path.join(process.cwd(),'assets/component-product-variant-picker.css'),'utf8');
  return '<style>'+css+'</style><section class="case" id="variant-pills"><form id="product-form-pill-test"></form>'+html+'</section>';
};
export async function verify({root}){
  const {chromium}=await import('playwright');
  const browser=await chromium.launch({headless:true});
  try{
    const source=fs.readFileSync(path.join(root,'assets/global.js'),'utf8');
    const start=source.indexOf('class VariantSelects extends HTMLElement');
    const marker="customElements.define('variant-selects', VariantSelects);";
    const end=source.indexOf(marker,start);
    assert(start>=0&&end>start);
    for(const width of [375,1440]){
      const page=await browser.newPage({viewport:{width,height:900}});
      await page.goto(pathToFileURL(harnessOutPath(root,'pdp-variant-pills')).href);
      await page.evaluate(()=>{window.PUB_SUB_EVENTS={optionValueSelectionChange:'options'};window.events=[];window.publish=(name,payload)=>window.events.push({name,ids:payload.data.selectedOptionValues,url:payload.data.target.dataset.productUrl});});
      await page.addScriptTag({content:source.slice(start,end+marker.length)});
      const get=id=>page.locator('#variant-pills input[data-option-value-id="'+id+'"]');
      assert.equal(await get(11).evaluate(el=>el.form?.id),'product-form-pill-test');
      assert.equal(await get(11).getAttribute('id'),'pill-test-1-0');
      assert(await get(11).isChecked());
      assert(await get(21).isChecked());
      assert(await get(12).isEnabled(),'unavailable options must remain selectable for Shopify');
      assert.match(await get(12).getAttribute('aria-label'),/Large/);
      const box=await get(11).boundingBox();assert(box&&box.width>=24&&box.height>=24,'native DS radio must not be clipped');
      const style=el=>el.evaluate(node=>getComputedStyle(node).backgroundColor);
      await get(11).focus();
      await page.keyboard.press('ArrowRight');
      assert(await get(12).isChecked(),'native keyboard selection');
      assert.deepEqual(await page.evaluate(()=>window.events.at(-1)),{name:'options',ids:['12','21'],url:'/products/demo'});
      await get(13).click();
      assert(await get(13).isChecked());
      assert(!(await get(12).isChecked()));
      assert.deepEqual(await page.evaluate(()=>window.events.at(-1)),{name:'options',ids:['13','21'],url:'/products/other'});
      assert.notEqual(await style(get(13)),await style(get(11)),'selected radio should differ visually');
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),'horizontal overflow');
      await page.close();
    }
  }finally{await browser.close();}
}
