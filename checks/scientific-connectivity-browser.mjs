import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync,writeFileSync} from 'node:fs';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE??'playwright');
const out=resolve(process.argv[2]??'output/scientific-connectivity');
const expectedSvgCount=JSON.parse(readFileSync(join(out,'report.json'),'utf8')).length;
const browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{})});
const report=[];
try{
 for(const width of [1280,390]){
  const page=await browser.newPage({viewport:{width,height:900}});
  const errors=[];const network=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  await page.goto(pathToFileURL(join(out,'connectivity.html')).href);
  const result=await page.evaluate(()=>{
   const roots=[...document.querySelectorAll('.figure > svg')];
   const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
   const broken=[];
   for(const e of document.querySelectorAll('[marker-end],[href],[xlink\\:href]')){
    for(const k of ['marker-end','href','xlink:href']){
     const v=e.getAttribute(k);const id=v?.match(/^url\(#([^)]*)\)$/)?.[1]??(v?.startsWith('#')?v.slice(1):null);
     if(id&&!document.getElementById(id))broken.push(id);
    }
   }
   const clipped=[];
   for(const root of roots){
    const box=root.viewBox.baseVal;
    for(const e of root.querySelectorAll('[data-node-id],[data-edge-id],[data-tex]')){
     const b=e.getBBox();
     if(![b.x,b.y,b.width,b.height].every(Number.isFinite)||b.x<box.x-1||b.y<box.y-1||b.x+b.width>box.x+box.width+1||b.y+b.height>box.y+box.height+1)clipped.push(e.getAttribute('data-node-id')??e.getAttribute('data-edge-id')??e.getAttribute('data-tex'));
    }
   }
   return {svgCount:roots.length,duplicateIds:ids.length-new Set(ids).size,broken,clipped,horizontalOverflow:document.documentElement.scrollWidth>innerWidth};
  });
  assert.equal(result.svgCount,expectedSvgCount);
  assert.equal(result.duplicateIds,0);
  assert.deepEqual(result.broken,[]);
  assert.deepEqual(result.clipped,[]);
  assert.equal(result.horizontalOverflow,false);
  assert.deepEqual(errors,[]);
  assert.deepEqual(network,[]);
  await page.screenshot({path:join(out,'browser-'+width+'.png'),fullPage:true});
  report.push({width,...result,errors,network});
  await page.close();
 }
}finally{await browser.close()}
writeFileSync(join(out,'browser-report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
