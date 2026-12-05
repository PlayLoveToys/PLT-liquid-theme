import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const roots = ['assets','blocks','config','layout','sections','snippets','styles','templates'];
const posix = p => p.split(path.sep).join('/');
const kind = p => p.split('/')[0];
const walk = (root, dir) => fs.existsSync(path.join(root,dir)) ? fs.readdirSync(path.join(root,dir),{withFileTypes:true}).flatMap(e => e.isDirectory() ? walk(root,dir+'/'+e.name) : e.isFile() ? [dir+'/'+e.name] : []) : [];
const strip = s => s.replace(/{%[-\s]*comment\s*-?%}[\s\S]*?{%[-\s]*endcomment\s*-?%}/g,'').replace(/{%[-\s]*#[\s\S]*?%}/g,'');
// Inspect actual Liquid statements, not HTML tags or schema prose.
function liquidStatements(source) {
  const statements=[];
  const markup=source.replace(/{%-?\s*(schema|raw)\s*-?%}[\s\S]*?{%-?\s*end\1\s*-?%}/g,'');
  for(const m of markup.matchAll(/{%-?\s*([\s\S]*?)\s*-?%}/g)){
    const tag=m[1].trim();
    if(/^liquid(?:\s|$)/.test(tag)){
      statements.push(...tag.replace(/^liquid\b/,'').split(/\r?\n/).map(l=>l.trim()).filter(l=>l&&!l.startsWith('#')));
    }else if(tag&&!tag.startsWith('#'))statements.push(tag);
  }
  return statements;
}
export function inventory(root) {
  const files = roots.flatMap(d=>walk(root,d)).sort();
  const known = new Set(files), edges=[], unresolved=[], dynamic=[], markers={};
  const edge=(from,to,via)=>{if(known.has(to))edges.push({from,to,via});else unresolved.push({from,to,via});};
  for(const from of files){
    if(!/\.(liquid|json|css|js|mjs)$/.test(from)||from==='assets/theme.css'||from==='assets/plt-web-components.bundle.js')continue;
    const s=strip(fs.readFileSync(path.join(root,from),'utf8'));
    if(from.endsWith('.liquid')) {
      for(const m of liquidStatements(s).flatMap(tag=>[...tag.matchAll(/^(render|include|section|sections)\s+(['"])([^'"\n]+)\2/g)])) {
        const d=m[1]==='section'||m[1]==='sections'?'sections':'snippets';
        edge(from,d+'/'+m[3]+'.'+(m[1]==='sections'?'json':'liquid'),m[1]);
      }
      for(const m of liquidStatements(s).flatMap(tag=>[...tag.matchAll(/^(render|include|section|sections)\s+([^\s'"%}][^\s,%}]*)/g)]))dynamic.push({from,via:m[1],expression:m[2]});
      for(const m of s.matchAll(/(['"])([^'"\n]+)\1\s*\|\s*(asset_url|asset_img_url|inline_asset_content)\b/g))edge(from,'assets/'+m[2],m[3]);
      for(const m of s.matchAll(/(?:\b([\w.]+)\s*\|\s*(asset_url|asset_img_url|inline_asset_content)\b)/g))dynamic.push({from,via:m[2],expression:m[1]});
      if(/content_for\s+['"]blocks?['"]|['"]@(?:app|theme)['"]/.test(s))dynamic.push({from,via:'theme/app blocks',expression:'runtime or editor-selected'});
      for(const m of liquidStatements(s).flatMap(tag=>[...tag.matchAll(/^(?:render|include)\s+['"]defer-stylesheet['"][^%]*?\basset\s*:\s*['"]([^'"]+)['"]/g)]))edge(from,'assets/'+m[1],'defer-stylesheet');
      markers[from]={ds:/\b(?:d-|theme-|plt-)[\w-]+/.test(s),legacy:/\b(?:grid__item|grid--[\w-]+|field__input|button--[\w-]+|multicolumn-card|slider__slide|card-wrapper)\b/.test(s),inlineStyle:/\bstyle\s*=|{%[-\s]*style\b|<style\b/i.test(s)};
    }
    if(from.endsWith('.json')&&['templates','sections','config'].includes(kind(from))){
      try{
        const obj=JSON.parse(s.replace(/^\s*\/\*[\s\S]*?\*\//,''));
        function visit(o){if(!o||typeof o!=='object')return;for(const [k,v] of Object.entries(o)){if((k==='sections'||k==='blocks')&&v&&typeof v==='object'){for(const item of Object.values(v)){if(item&&typeof item.type==='string'){const to=k+'/'+item.type+'.liquid';if(known.has(to)||k==='sections')edge(from,to,k+': '+(item.disabled?'disabled':'configured'));else dynamic.push({from,via:k,expression:item.type});}}}visit(v);}}visit(obj);
      }catch(e){dynamic.push({from,via:'json parse',expression:e.message});}
    }
    if(/\.(css|js|mjs)$/.test(from)){
      for(const m of s.matchAll(/(?:@import\s+(?:url\(\s*)?|\bfrom\s+|\bimport\s*\(\s*)['"]([^'"]+)['"]/g)){
        if(m[1].startsWith('.'))edge(from,posix(path.normalize(path.join(path.dirname(from),m[1]))),'import');
        else dynamic.push({from,via:'external or package import',expression:m[1]});
      }
    }
  }
  const unique=a=>[...new Map(a.map(x=>[JSON.stringify(x),x])).values()];
  const refs=unique(edges), parents=new Map(files.map(p=>[p,[]]));for(const e of refs)parents.get(e.to).push(e.from);
  const reachable=new Set(files.filter(p=>/^(layout|templates)\//.test(p)||p==='config/settings_data.json'||p==='styles/global.css'));
  let changed=true;while(changed){changed=false;for(const e of refs)if(reachable.has(e.from)&&!reachable.has(e.to)){reachable.add(e.to);changed=true;}}
  return {schema_version:1,method:'static literal reference candidates; not proof of runtime reachability or visual conformance',counts:Object.fromEntries(roots.map(d=>[d,files.filter(p=>kind(p)===d).length])),files:files.map(p=>({path:p,kind:kind(p),reference_status:reachable.has(p)?'reachable-candidate':parents.get(p).length?'referenced-unresolved-root':'no-literal-reference',consumers:[...new Set(parents.get(p))].sort(),...(markers[p]?{signals:markers[p]}:{})})),edges:refs,unresolved:unique(unresolved),dynamic:unique(dynamic)};
}
if(process.argv.includes('--self-test')){
  const os=await import('node:os');const root=fs.mkdtempSync(path.join(os.tmpdir(),'ds-inventory-'));
  try{for(const [p,s] of Object.entries({'templates/index.json':'{"sections":{"x":{"type":"hero"}}}','sections/hero.liquid':"{% render 'card' %} {{ 'base.css' | asset_url }} {% render dynamic_name %}", 'snippets/card.liquid':'<div class="d-card">x</div>', 'assets/base.css':'body {}','assets/unused.css':'','layout/theme.liquid':"{% render 'defer-stylesheet', asset: 'base.css' %}",'snippets/defer-stylesheet.liquid':''})){fs.mkdirSync(path.dirname(path.join(root,p)),{recursive:true});fs.writeFileSync(path.join(root,p),s);}
    assert.deepEqual(liquidStatements('<section class="hero">render the text</section>{% schema %}{"name":"render the card"}{% endschema %}{%- liquid\n render \'card\'\n # render ignored\n render dynamic_name\n-%}'),["render 'card'","render dynamic_name"]);const r=inventory(root);assert(r.edges.some(e=>e.from==='templates/index.json'&&e.to==='sections/hero.liquid'));assert(r.edges.some(e=>e.to==='assets/base.css'&&e.via==='defer-stylesheet'));assert(r.dynamic.some(e=>e.expression==='dynamic_name'));assert(r.files.find(e=>e.path==='snippets/card.liquid').signals.ds);assert.equal(r.files.find(e=>e.path==='assets/unused.css').reference_status,'no-literal-reference');console.log('inventory-ds self-test: PASS');
  }finally{fs.rmSync(root,{recursive:true,force:true});}
}else{const root=path.resolve(process.cwd());const out=inventory(root);process.stdout.write(JSON.stringify(out,null,2)+'\n');}
