import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

export default async ({engine})=>{
  engine.registerFilter('image_url',image=>image.url);
  const values=[
    {id:11,name:'Pink & rose',selected:true,available:true,product_url:'/products/demo',swatch:{color:{rgb:'200, 20, 80'}}},
    {id:12,name:'Pattern',selected:false,available:false,product_url:'/products/demo',swatch:{image:{url:'/swatch.png',width:120,height:80,presentation:{focal_point:'25% 70%'}}}},
    {id:13,name:'Other',selected:false,available:true,product_url:'/products/other'}
  ];
  const product={has_only_default_variant:false,options_with_values:[{position:1,name:'Color',selected_value:values[0],values}],selected_or_first_available_variant:{id:101,available:true}};
  const render=(shape,id)=>engine.parseAndRender("{% render 'product-variant-picker', product: product, block: block, product_form_id: form_id, section: section %}",{product,section:{id,settings:{}},form_id:'product-form-'+id,block:{settings:{picker_type:'button',swatch_shape:shape}}});
  const circle=await render('circle','swatch-circle');
  const square=await render('square','swatch-square');
  assert.match(circle,/class="plt-swatch plt-swatch--circle"/);
  assert.match(square,/class="plt-swatch plt-swatch--square"/);
  assert.match(circle,/background-color: rgb\(200, 20, 80\);/);
  assert.match(circle,/object-position: 25% 70%;/);
  assert.match(circle,/width="120" height="80"/);
  assert.match(circle,/aria-label="Pink &amp; rose"/);
  assert.match(circle,/data-status="unavailable"/);
  assert.equal((circle.match(/form="product-form-swatch-circle"/g)||[]).length,3);
  assert.equal((circle.match(/class="plt-swatch plt-swatch--circle"/g)||[]).length,2,'missing swatch should remain a text-only choice');
  assert.doesNotMatch(circle,/swatch-input__input|swatch-input__label/);
  const css=fs.readFileSync(path.join(process.cwd(),'assets/component-product-variant-picker.css'),'utf8');
  return '<style>'+css+'</style><section class="case" id="circle"><form id="product-form-swatch-circle"></form>'+circle+'</section><section class="case" id="square"><form id="product-form-swatch-square"></form>'+square+'</section>';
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
      await page.goto(pathToFileURL(harnessOutPath(root,'pdp-variant-swatches')).href);
      await page.evaluate(()=>{window.PUB_SUB_EVENTS={optionValueSelectionChange:'options'};window.events=[];window.publish=(name,payload)=>window.events.push({name,ids:payload.data.selectedOptionValues,url:payload.data.target.dataset.productUrl});});
      await page.addScriptTag({content:source.slice(start,end+marker.length)});
      const group=page.locator('#circle');
      const choice=id=>group.locator('label').filter({has:page.locator('input[data-option-value-id="'+id+'"]')});
      const radio=id=>group.locator('input[data-option-value-id="'+id+'"]');
      assert.equal(await choice(11).locator('.plt-swatch').count(),1);
      assert.equal(await choice(11).locator('img').count(),0,'color-only swatch must not create an image');
      assert.equal(await choice(12).locator('img').count(),1);
      assert.equal(await choice(13).locator('.plt-swatch').count(),0,'missing swatch must render text only');
      assert(await radio(11).isChecked());
      assert(await radio(12).isEnabled());
      assert.equal(await radio(11).evaluate(el=>el.form?.id),'product-form-swatch-circle');
      assert.equal(await group.locator('.plt-swatch--circle').first().evaluate(el=>getComputedStyle(el).borderRadius),'50%');
      assert.equal(await page.locator('#square .plt-swatch--square').first().evaluate(el=>getComputedStyle(el).borderRadius),'0px');
      assert.equal(await choice(12).locator('img').evaluate(el=>getComputedStyle(el).objectPosition),'25% 70%');
      await radio(11).focus();
      await page.keyboard.press('ArrowRight');
      assert(await radio(12).isChecked());
      assert(await choice(12).evaluate(el=>el.classList.contains('d-btn-primary')));
      assert(await choice(11).evaluate(el=>el.classList.contains('d-btn-outline')));
      assert.deepEqual(await page.evaluate(()=>window.events.at(-1)),{name:'options',ids:['12'],url:'/products/demo'});
      await choice(13).click();
      assert(await radio(13).isChecked());
      assert.deepEqual(await page.evaluate(()=>window.events.at(-1)),{name:'options',ids:['13'],url:'/products/other'});
      const current=group.locator('[data-selected-value]');
      assert.equal(await current.textContent(),'Other');
      assert.equal(await current.evaluate(el=>getComputedStyle(el).textTransform),'none','current value must retain the canonical DS typography');
      assert.equal(await current.innerText(),'Other');
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),'horizontal overflow');
      await page.close();
    }
  }finally{await browser.close();}
}
