import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {harnessOutPath} from '../lib/verify-carousel-slides.mjs';

export default async ({engine})=>{
  engine.registerFilter('inline_asset_content',()=>'<svg aria-hidden="true"></svg>');
  const values=[
    {id:11,name:'Small & compact',available:true,selected:true,product_url:'/products/demo'},
    {id:12,name:'Large',available:false,selected:false,product_url:'/products/demo'},
    {id:13,name:'Another product',available:true,selected:false,product_url:'/products/other'}
  ];
  const section={id:'variant-test',settings:{}};
  const product={has_only_default_variant:false,options_with_values:[
    {position:1,name:'Size',selected_value:values[0],values},
    {position:2,name:'Material',selected_value:{name:'Steel'},values:[
      {id:21,name:'Steel',available:true,selected:true,product_url:'/products/demo'},
      {id:22,name:'Glass',available:true,selected:false,product_url:'/products/demo'}
    ]}
  ],selected_or_first_available_variant:{id:101,available:true}};
  const template="{% render 'product-variant-picker', product: product, block: block, product_form_id: form_id, section: section %}";
  const render=(p,settings)=>engine.parseAndRender(template,{product:p,section,form_id:'product-form-variant-test',block:{settings,shopify_attributes:'data-editor-block="variant"'}});
  const ordinary=await render(product,{picker_type:'dropdown',swatch_shape:'none'});
  assert.equal((ordinary.match(/class="d-select w-full"/g)||[]).length,2);
  assert.match(ordinary,/name="options\[Size\]"/);
  assert.match(ordinary,/form="product-form-variant-test"/);
  assert.match(ordinary,/data-option-value-id="12"/);
  assert.match(ordinary,/id="variant-test-1-0"/);
  assert.match(ordinary,/id="variant-test-2-1"/);
  assert.match(ordinary,/data-product-url="\/products\/other"/);
  assert.match(ordinary,/Small &amp; compact/);
  assert.match(ordinary,/data-selected-variant/);
  assert.doesNotMatch(ordinary,/class="select__select"|class="select"/);
  assert.equal((await render({...product,has_only_default_variant:true},{picker_type:'dropdown'})).trim(),'');
  const swatchValues=values.map(v=>({...v,swatch:{color:{rgb:'10, 20, 30'}}}));
  const swatch=await render({...product,options_with_values:[{...product.options_with_values[0],values:swatchValues,selected_value:swatchValues[0]}]},{picker_type:'dropdown',swatch_shape:'square'});
  assert.match(swatch,/class="d-select w-full min-w-0"/);
  assert.match(swatch,/data-plt-dropdown-swatch-preview/);
  assert.match(swatch,/template data-plt-option-swatch=/);
  assert.doesNotMatch(swatch,/class="select__select"|class="dropdown-swatch"|data-option-swatch-value=/);
  const css=fs.readFileSync(path.join(process.cwd(),'assets/component-product-variant-picker.css'),'utf8');
  return '<style>'+css+'</style><section class="case" id="variant-ordinary"><form id="product-form-variant-test"></form>'+ordinary+'</section><section class="case" id="variant-swatch">'+swatch.replaceAll('variant-test','variant-swatch-test')+'</section>';
};

export async function verify({root}){
  const {chromium}=await import('playwright');
  const browser=await chromium.launch({headless:true});
  try{
    const source=fs.readFileSync(path.join(root,'assets/global.js'),'utf8');
    const start=source.indexOf('class VariantSelects extends HTMLElement');
    const marker="customElements.define('variant-selects', VariantSelects);";
    const end=source.indexOf(marker,start);
    assert(start>=0&&end>start,'production VariantSelects class not found');
    for(const width of [375,1440]){
      const page=await browser.newPage({viewport:{width,height:900}});
      await page.goto(pathToFileURL(harnessOutPath(root,'pdp-variant-dropdown')).href);
      await page.evaluate(()=>{window.PUB_SUB_EVENTS={optionValueSelectionChange:'options'};window.events=[];window.publish=(name,payload)=>{window.events.push({name,ids:payload.data.selectedOptionValues,url:payload.data.target.dataset.productUrl});};});
      await page.addScriptTag({content:source.slice(start,end+marker.length)});
      const ordinary=page.locator('#variant-ordinary variant-selects');
      const selects=ordinary.locator('select');
      assert.equal(await selects.count(),2);
      assert.equal(await selects.first().locator('option:checked').getAttribute('data-option-value-id'),'11');
      await selects.first().selectOption({label:'Another product'});
      const result=await page.evaluate(()=>window.events.at(-1));
      assert.deepEqual(result,{name:'options',ids:['13','21'],url:'/products/other'});
      assert.equal(await selects.first().locator('option[selected]').count(),1);
      assert.equal(await selects.first().locator('option[selected]').getAttribute('data-option-value-id'),'13');
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+2),'horizontal overflow');
      await page.close();
    }
  }finally{await browser.close();}
}
