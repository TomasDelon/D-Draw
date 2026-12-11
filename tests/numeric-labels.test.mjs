import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {numberTemplate} from '../interactive/number-template.mjs';
import {compileNumericData} from '../interactive/numeric-compile.mjs';
import {createNumericRenderer} from '../interactive/numeric-runtime.mjs';
import {compileRecipe} from '../interactive/custom.mjs';
import {renderMath} from '../engine/src/mathjax.js';
import triangle from '../examples/custom-triangle-area.mjs';
import signed from '../examples/custom-signed-integral.mjs';
import incline from '../examples/custom-incline.mjs';
import rc from '../examples/custom-rc.mjs';

const check=(renderer,tex,display=false)=>assert.deepEqual(renderer(tex,display),renderMath(tex,display),tex);
const samples=(definition,params)=>{
  const all=new Map();
  function visit(n){
    if(n.kind==='math')all.set((n.display?'D':'I')+n.tex,[n.tex,!!n.display]);
    n.children?.forEach(visit);
  }
  for(const p of params)visit(definition.build(p));
  return all;
};
function generator(seed=0x5EED){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
}

test('decimal slots validate values independently and match literal TeX',()=>{
  const t=numberTemplate(['x=','\\quad y=',''],[{integerDigits:2,decimals:[0,2],signed:true},{decimals:1}]);
  assert.equal(t('-12.34','0.5'),'x=-12.34\\quad y=0.5');
  for(const a of ['NaN','+2','1e2','1.2','123','1\n','--2','1\\quad y=2'])assert.throws(()=>t(a,'0.5'),RangeError);
  assert.throws(()=>t(1,'0.5'),TypeError);
  assert.throws(()=>numberTemplate(['','',''],[{},{}]),TypeError);
  for(const slot of [{integerDigits:0},{decimals:7},{decimals:[1,1]},{signed:'yes'},{typo:1}])
    assert.throws(()=>numberTemplate(['',''],[slot]));
});

test('same-shape digit replacement preserves exact MathJax XML and dimensions',()=>{
  const eq=numberTemplate(['S=\\frac{4h}{2}\\approx',''],[{decimals:2,signed:true}]);
  const deg=numberTemplate(['\\theta=','^\\circ'],[{integerDigits:2,decimals:[0,1]}]);
  const data=compileNumericData({numericLabels:[eq.spec,deg.spec]},new Map([['D'+eq('0.00'),[eq('0.00'),true]]]));
  const fast=createNumericRenderer(data),random=generator();
  // Every digit, all vertical metric classes, signed zero, changing decimal width
  // and a second independent display-mode layout.
  for(const d of '0123456789'){
    for(const e of '0123456789'){
      check(fast,eq(d+'.'+e+d));
      check(fast,deg(d+e+'.'+d));
    }
    check(fast,eq('-'+d+'.'+d+d),true);
  }
  for(let i=0;i<120;i++){
    const n=(random()*19.988-9.994).toFixed(2);
    check(fast,eq(n));check(fast,eq(n),true);
    check(fast,deg((random()*99.4).toFixed(i%2)));
  }
  assert.throws(()=>fast('S=999'),/Unknown/);
  assert.throws(()=>fast(eq('1.23')+'\n'),/Unknown/);
});

test('four continuous recipes preserve original labels at non-slider values',()=>{
  const random=generator(123456);
  for(const [def,params] of [
    [triangle,Array.from({length:80},()=>({x:-1.5+3*random(),h:.8+2.4*random()}))],
    [signed,Array.from({length:120},()=>({a:-2.5+2.25*random(),b:.25+2.25*random()}))],
    [incline,[{angle:0},{angle:90},...Array.from({length:80},()=>({angle:90*random()}))]],
    [rc,[{time:0},{time:5},...Array.from({length:80},()=>({time:5*random()}))]]
  ]){
    const defaults=Object.fromEntries(Object.entries(def.props).map(([k,p])=>[k,p.default]));
    const staticSamples=[defaults];
    for(const [k,p] of Object.entries(def.props))staticSamples.push({...defaults,[k]:p.minimum},{...defaults,[k]:p.maximum});
    const fast=createNumericRenderer(compileNumericData(def,samples(def,staticSamples)));
    for(const [tex,display] of samples(def,params).values())check(fast,tex,display);
  }
});

test('numeric mode rejects unsupported glyph variants; auto reports full-renderer fallback',async()=>{
  const dir=await mkdtemp(tmpdir()+'/md-numeric-');
  try{
    const path=dir+'/bad.mjs';
    await writeFile(path,String.raw`export default {id:'bold-number',title:'Bold number',labelMode:'auto',
      numericLabels:[{parts:['\\mathbf{','}'],formats:[{decimals:0}]}],
      build:()=>({viewBox:[0,0,20,20],children:[{kind:'math',tex:'\\mathbf{7}',x:10,y:10}]})};`);
    await assert.rejects(compileRecipe(path,{labels:'numeric'}),/Numeric slot|Nonstandard digit|Expected one normal/);
    const r=await compileRecipe(path);
    assert.equal(r.describe().labelMode,'dynamic');
    assert.match(r.describe().labelFallback,/Numeric slot|Nonstandard digit|Expected one normal/);
    assert(r.svg().includes('<svg '));
  }finally{await rm(dir,{recursive:true,force:true})}
});

for(const file of ['custom-triangle-area','custom-signed-integral','custom-rc','custom-incline']){
  test(file+' numeric runtime is compact, offline and keeps the full MathJax poster',async()=>{
    const r=await compileRecipe(new URL('../examples/'+file+'.mjs',import.meta.url));
    assert.equal(r.describe().labelMode,'numeric');
    assert.doesNotMatch(r.sharedRuntime(),/vendor\/mathjax|class TeXFont|new Function\(/);
    // The direct-manipulation and compatibility profiles share one runtime.
    // Keep the tighter limit for the other fixtures; RC has the largest poster.
    assert(Buffer.byteLength(r.svg())<(file==='custom-rc'?110000:103000));
    const full=await compileRecipe(new URL('../examples/'+file+'.mjs',import.meta.url),{labels:'dynamic'});
    assert.equal(full.describe().labelMode,'dynamic');
    assert.equal(r.svg().split('<script type=')[0],full.svg().split('<script type=')[0]);
    assert(Buffer.byteLength(r.svg())<.12*Buffer.byteLength(full.svg()));
  });
}
