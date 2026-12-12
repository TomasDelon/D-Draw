// Compare the actual specialized and full SVG players, not Node-only geometry.
import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {compileRegistered} from '../interactive/registered.mjs';
import {interactiveSVG} from '../Math-Diagrams-interactive.mjs';
const pw=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const engines=process.argv.slice(2);if(!engines.length)engines.push('chromium','firefox');
const dir=fileURLToPath(new URL('../output/selective-registered/',import.meta.url));
mkdirSync(dir,{recursive:true});
const fixtures=[
  {id:'vector-projection-study',name:'vector',states:[{}, {vectorX:0,vectorY:0},{angle:0,vectorX:2,vectorY:0},{angle:0,vectorX:0,vectorY:2},
    {angle:-1.43,vectorX:-2.7,vectorY:2.1},{angle:.12345,vectorX:1.2345,vectorY:-.789}]},
  {id:'sphere-section',name:'sphere',states:[{}, {height:0},{height:-.95},{height:.95},{height:.12345},
    {height:-.1234},{height:-.12345},{height:.3123456789},{height:.64,elevation:1.55},
    {height:-.4,elevation:-1.55},{azimuth:2.8,elevation:-.8,material:'shaded'}]}
];
const report={fixtures:{},engines:{}};
const poster=xml=>xml.slice(0,xml.indexOf('<script'));
for(const f of fixtures){
  const r=await compileRegistered(f.id);
  const a=interactiveSVG(f.id),b=r.svg();
  assert.equal(poster(a),poster(b));
  report.fixtures[f.name]={originalBytes:Buffer.byteLength(a),selectedBytes:Buffer.byteLength(b),
    posterBytes:Buffer.byteLength(poster(b)),originalScriptBytes:Buffer.byteLength(a)-Buffer.byteLength(poster(a)),
    selectedScriptBytes:Buffer.byteLength(b)-Buffer.byteLength(poster(b)),labelMode:r.describe().labelMode};
  for(const theme of ['light','dark']){
    writeFileSync(join(dir,f.name+'-'+theme+'-full.svg'),interactiveSVG(f.id,{}, {theme}));
    writeFileSync(join(dir,f.name+'-'+theme+'-selected.svg'),r.svg({}, {theme}));
  }
}
for(const engine of engines){
  const browser=await pw[engine].launch({headless:true}),r=report.engines[engine]={version:browser.version(),comparisons:0,errors:0,externalRequests:0};
  try{
    for(const f of fixtures)for(const theme of ['light','dark']){
      const context=await browser.newContext({viewport:{width:780,height:560},offline:true});
      const pages=await Promise.all([context.newPage(),context.newPage()]),errors=[],external=[];
      for(const p of pages){
        p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
        p.on('request',req=>{if(/^https?:/.test(req.url()))external.push(req.url())});
      }
      try{
        await Promise.all(pages.map(async(p,i)=>{
          await p.goto(pathToFileURL(join(dir,f.name+'-'+theme+(i?'-selected':'-full')+'.svg')).href);
          await p.waitForFunction(()=>document.documentElement.matches('[data-md-ready],[data-md-error]'),{},{timeout:20000});
          assert.equal(await p.evaluate(()=>document.documentElement.getAttribute('data-md-error')),null);
        }));
        for(const patch of f.states){
          const result=await Promise.all(pages.map(p=>p.evaluate(patch=>{
            const root=document.documentElement,api=root.mathDiagrams;
            if(!api.set(patch,false))throw Error(root.getAttribute('data-md-status')||'Update rejected');
            return {state:api.snapshot(),art:root.querySelector('#md-art').innerHTML,
              exported:api.exportSVG({view:false}),toolbar:!!root.querySelector('#md-controls')};
          },patch)));
          assert.deepEqual(result[0],result[1],f.name+' '+theme+' '+JSON.stringify(patch));
          r.comparisons++;
        }
        assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
      }finally{await context.close()}
    }
    console.log('PASS',engine,r.comparisons,'exact live and static comparisons');
  }finally{await browser.close()}
}
writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
