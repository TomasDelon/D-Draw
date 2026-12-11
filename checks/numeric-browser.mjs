// Compare the actual self-contained SVG player against the full MathJax player.
// Run on a machine with Playwright and its matching browser installations.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {compileRecipe} from '../interactive/custom.mjs';
import {timeline as rcTimeline} from '../examples/custom-rc.mjs';
import {timeline as inclineTimeline} from '../examples/custom-incline.mjs';

const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const engines=process.argv.slice(2);if(!engines.length)engines.push('chromium','firefox');
const dir=fileURLToPath(new URL('../output/numeric-check/',import.meta.url));
mkdirSync(dir,{recursive:true});
const fixtures=[
  {name:'triangle-area',file:'custom-triangle-area',params:[{x:0,h:.8},{x:.613,h:1.23456},{x:-1,h:2.55},{x:1.5,h:3.2}]},
  {name:'signed-integral',file:'custom-signed-integral',params:[{a:-2.5,b:.25},{a:-1.234,b:2.345},{a:-2,b:2},{a:-.25,b:2.5}]},
  {name:'incline',file:'custom-incline',timeline:inclineTimeline,theme:'dark',params:[{angle:0},{angle:12.345},{angle:44.444},{angle:90}]},
  {name:'rc',file:'custom-rc',timeline:rcTimeline,params:[{time:0},{time:.12345},{time:1},{time:5}]}
];
const report={fixtures:{},engines:{}};
for(const f of fixtures){
  const file=new URL('../examples/'+f.file+'.mjs',import.meta.url);
  const a=await compileRecipe(file),b=await compileRecipe(file,{labels:'dynamic'});
  const opts={theme:f.theme||'light',timeline:f.timeline};
  const compact=a.svg({},opts),full=b.svg({},opts);
  writeFileSync(join(dir,f.name+'-numeric.svg'),compact);writeFileSync(join(dir,f.name+'-dynamic.svg'),full);
  report.fixtures[f.name]={compact:Buffer.byteLength(compact),dynamic:Buffer.byteLength(full),inline:Buffer.byteLength(a.svg({},{...opts,runtime:'inline'}))};
}
const percentile=(xs,p)=>[...xs].sort((a,b)=>a-b)[Math.min(xs.length-1,Math.ceil(xs.length*p)-1)];
const open=async(page,file)=>{
  await page.goto(pathToFileURL(join(dir,file)).href);
  await page.waitForFunction(()=>document.documentElement.matches('[data-md-ready],[data-md-error]'));
  assert.equal(await page.evaluate(()=>document.documentElement.getAttribute('data-md-error')),null);
};
const read=page=>page.evaluate(()=>{
  const api=document.documentElement.mathDiagrams;
  return {state:api.snapshot(),art:document.querySelector('#md-art').innerHTML,exported:api.exportSVG({view:false})};
});
for(const name of engines){
  const browser=await pw[name].launch({headless:true});
  const result=report.engines[name]={version:browser.version(),fixtures:{}};
  try{
    for(const f of fixtures){
      const pages=await Promise.all([browser.newPage({viewport:{width:780,height:660}}),browser.newPage({viewport:{width:780,height:660}})]);
      const errors=[],network=[];
      for(const page of pages){
        page.on('pageerror',e=>errors.push(e.message));
        page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
        page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
      }
      try{
        await Promise.all(pages.map((page,i)=>open(page,f.name+(i?'-dynamic.svg':'-numeric.svg'))));
        let comparisons=0;
        const compare=async()=>{
          const [a,b]=await Promise.all(pages.map(read));assert.deepEqual(a.state,b.state);
          assert.equal(a.art,b.art,'Exact live vector artwork differs for '+f.name);
          assert.equal(a.exported,b.exported,'Exact static SVG differs for '+f.name);
          comparisons++;
        };
        await compare();
        for(const patch of f.params){
          for(const page of pages)assert(await page.evaluate(p=>document.documentElement.mathDiagrams.set(p,false),patch));
          await compare();
        }
        if(f.timeline){
          for(const t of [.123,.375,.891,1]){
            for(const page of pages)assert(await page.evaluate(t=>document.documentElement.mathDiagrams.timeline.seek(t),t));
            await compare();
          }
        }
        // Warm API update timing, not frame-rate or end-to-end rendering latency.
        const timings=[];
        for(const page of pages){
          const times=await page.evaluate(params=>{
            const api=document.documentElement.mathDiagrams;
            const elapsed=[];
            for(let i=0;i<24;i++){
              const p=params[i%params.length],t=performance.now();
              if(!api.set(p,false))throw Error('Update rejected');
              elapsed.push(performance.now()-t);
            }
            return elapsed;
          },f.params);
          timings.push({medianMs:percentile(times,.5),p95Ms:percentile(times,.95)});
        }
        assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
        await pages[0].screenshot({path:join(dir,name+'-'+f.name+'.png')});
        result.fixtures[f.name]={comparisons,numeric:timings[0],dynamic:timings[1]};
        console.log('PASS',name,f.name,comparisons,'exact comparisons',JSON.stringify(result.fixtures[f.name]));
      }finally{await Promise.all(pages.map(p=>p.close()))}
    }
  }finally{await browser.close()}
}
writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
