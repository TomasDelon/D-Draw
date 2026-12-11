import assert from 'node:assert/strict';
import test from 'node:test';
import {gunzipSync} from 'node:zlib';
import {customProvider,parameter,choice} from '../interactive/definition.mjs';
import {compileRecipe} from '../interactive/custom.mjs';
import {packRuntime} from '../interactive/packing.mjs';
import {createInteractiveSVG} from '../interactive/export.mjs';
import {svg} from '../render.mjs';
import sine from '../examples/custom-sine.mjs';

test('trusted file compiles without registration, preserves the original poster and all scripts are offline',async()=>{
  const r=await compileRecipe(new URL('../examples/custom-sine.mjs',import.meta.url));
  assert.deepEqual(r.describe().handleParameters,{a:['a']});
  const xml=r.svg({a:-.8},{theme:'dark'});
  assert(xml.includes(svg(sine.build({a:-.8}),{theme:'dark',prefix:'poster'})));
  assert(Buffer.byteLength(xml)<90000);
  const base64=xml.match(/atob\('([\w+/=]+)'\)/)[1];
  assert.equal(gunzipSync(Buffer.from(base64,'base64')).toString(),r.sharedRuntime());
  assert.doesNotMatch(r.sharedRuntime(),/vendor\/mathjax|catalog\.mjs|node:fs|new Function\(/);
  assert(r.svg({}, {runtime:'./sine.js'}).includes('href="./sine.js"'));
  assert.throws(()=>r.svg({a:2}),/Invalid/);
  assert.throws(()=>r.svg({typo:0}),/Unknown/);
  assert.throws(()=>r.svg({}, {controls:['typo']}),/controls/);
  assert.throws(()=>r.svg({}, {timeline:{tracks:{a:[0,9]}}}),/timeline/);
});

test('bounded discrete labels cover every DFA state and dynamic recipes reject fixed mode',async()=>{
  const r=await compileRecipe('./examples/custom-dfa.mjs');
  assert(Buffer.byteLength(r.svg())<150000);
  for(let step=0;step<=7;step++){
    const label=r.scene({step}).children.at(-1).tex;
    assert(r.sharedRuntime().includes(JSON.stringify('I'+label)));
  }
  await assert.rejects(compileRecipe('./examples/custom-rc.mjs',{labels:'fixed'}),/Formula changes/);
  await assert.rejects(compileRecipe('./examples/custom-sine.mjs',{labels:'discrete'}),/integer or enum/);
});

test('custom descriptor checks reject malformed defaults, values and handles',()=>{
  const p=parameter('Count',1,1,7,2,'integer');
  const props={n:p,color:choice('Color','red',['red','blue'])};
  const builder=customProvider({...sine,props,build:({n})=>({viewBox:[0,0,20,30],children:[],n})});
  assert.equal(builder.recipe(sine.id).n,1);
  for(const patch of [{n:2},{n:9},{n:NaN},{color:'pink'},{color:3},{constructor:0}]){
    assert.throws(()=>builder.recipe(sine.id,patch),/Invalid|Unknown/);
  }
  for(const a of [{...p,step:0},{...p,default:2},{...p,maximum:4},choice('X','x',['y']),choice('Y','x',['x','x'])]){
    assert.throws(()=>customProvider({...sine,props:{a}}),/Invalid/);
  }
  assert.throws(()=>customProvider({...sine,build:()=>null}).describe(),/diagram scene/);
  assert.throws(()=>customProvider({...sine,build:()=>({viewBox:[0,0,10,10],children:[],handles:[{parameter:'a'}]})}).describe(),/handle/);
});

test('runtime path is a local JS asset and all user data remains XML text',()=>{
  for(const mode of ['http://example.org/a.js','//host/file.js','../other.js','data:text/javascript,alert()','bad".js','javascript:','/a.js',null,{}])
    assert.throws(()=>packRuntime('/* fixture */',mode),/runtime/);
  assert.deepEqual(packRuntime('runtime','./assets/runtime.min.js'),{href:'./assets/runtime.min.js'});
  assert.equal(packRuntime('exact','inline'),'exact');
  const title='A < B & "x" </title><script>bad()</script>';
  const provider=customProvider({...sine,title});
  const output=createInteractiveSVG(sine.id,{}, {},'const x="]]>";',provider);
  assert(output.includes('&lt;script&gt;bad()&lt;/script&gt;'));
  assert(!output.includes('<script>bad()'));
  assert(output.includes(']]]]><![CDATA[>'));
});

test('a shifted viewBox has an explicitly positioned nested poster',()=>{
  const recipe={id:'shift',title:'Shift',build:()=>({viewBox:[100,-10,50,50],children:[]})};
  const xml=createInteractiveSVG('shift',{},{},'/* test */',customProvider(recipe));
  assert(xml.includes('<g id="md-poster"><g transform="translate(100 -10)"><svg'));
});

test('snapping handles subnanometre ranges and uneven last steps',async()=>{
  const {snap}=await import('../interactive/handles.mjs');
  const tiny=parameter('Distance',0,0,1e-11,1e-12);
  assert.equal(snap(1.1e-12,tiny),1e-12);assert.equal(snap(1e-11,tiny),1e-11);
  assert.equal(snap(1,parameter('Value',0,0,1,.3)),1);
});

test('compilation observes an edited helper in the same Node session',async()=>{
  const {mkdtemp,writeFile,rm}=await import('node:fs/promises');
  const {tmpdir}=await import('node:os');
  const dir=await mkdtemp(tmpdir()+'/md-recipe-');
  try{
    const file=dir+'/test.mjs';
    await writeFile(file,"import {title} from './helper.mjs'; export default {id:'edit',title,labelMode:'fixed',build:()=>({viewBox:[0,0,10,10],children:[]})}");
    for(const title of ['First draft','Edited title']){
      await writeFile(dir+'/helper.mjs','export const title='+JSON.stringify(title));
      const r=await compileRecipe(file);
      assert.equal(r.describe().title,title);assert(r.sharedRuntime().includes(title));
      assert(!r.sharedRuntime().includes(dir));
    }
    await writeFile(file,"import {readFile} from 'node:fs';export default {}");
    await assert.rejects(compileRecipe(file),/Unsupported dependency/);
  }finally{await rm(dir,{recursive:true,force:true})}
});
