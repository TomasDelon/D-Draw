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
  const errors=[],network=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  await page.goto(pathToFileURL(join(out,'connectivity.html')).href);
  const light=await page.evaluate(()=>{
   const roots=[...document.querySelectorAll('.figure > svg')];
   const ids=[...document.querySelectorAll('[id]')].map(e=>e.id),broken=[],clipped=[];
   for(const e of document.querySelectorAll('[marker-end],[href],[xlink\\:href]')){
    for(const k of ['marker-end','href','xlink:href']){
     const v=e.getAttribute(k),id=v?.match(/^url\\(#([^)]*)\\)$/)?.[1]??(v?.startsWith('#')?v.slice(1):null);
     if(id&&!document.getElementById(id))broken.push(id);
    }
   }
   for(const root of roots){
    const box=root.viewBox.baseVal;
    for(const e of root.querySelectorAll('[data-node-id],[data-edge-id],[data-tex]')){
     const b=e.getBBox();
     if(![b.x,b.y,b.width,b.height].every(Number.isFinite)||b.x<box.x-1||b.y<box.y-1||b.x+b.width>box.x+box.width+1||b.y+b.height>box.y+box.height+1)clipped.push(e.getAttribute('data-node-id')??e.getAttribute('data-edge-id')??e.getAttribute('data-tex'));
    }
   }
   const firstNode=roots[0]?.querySelector('[data-node-id] circle');
   return {
    svgCount:roots.length,duplicateIds:ids.length-new Set(ids).size,broken,clipped,
    horizontalOverflow:document.documentElement.scrollWidth>innerWidth,
    toggleCount:document.querySelectorAll('#theme-toggle').length,
    theme:document.documentElement.dataset.theme,
    primaryStroke:firstNode?getComputedStyle(firstNode).stroke:null,
    paper:getComputedStyle(document.documentElement).getPropertyValue('--md-paper').trim(),
    markup:roots.map(root=>root.outerHTML).join('')
   };
  });
  assert.equal(light.svgCount,expectedSvgCount);
  assert.equal(light.toggleCount,1);
  assert.equal(light.theme,'light');
  assert.equal(light.duplicateIds,0);
  assert.deepEqual(light.broken,[]);
  assert.deepEqual(light.clipped,[]);
  assert.equal(light.horizontalOverflow,false);
  await page.screenshot({path:join(out,'browser-'+width+'-light.png'),fullPage:true});
  await page.locator('#theme-toggle').click();
  const dark=await page.evaluate(()=>{
   const roots=[...document.querySelectorAll('.figure > svg')],firstNode=roots[0]?.querySelector('[data-node-id] circle');
   return {
    svgCount:roots.length,theme:document.documentElement.dataset.theme,
    primaryStroke:firstNode?getComputedStyle(firstNode).stroke:null,
    paper:getComputedStyle(document.documentElement).getPropertyValue('--md-paper').trim(),
    markup:roots.map(root=>root.outerHTML).join(''),
    buttonText:document.querySelector('#theme-toggle')?.textContent,
    pressed:document.querySelector('#theme-toggle')?.getAttribute('aria-pressed')
   };
  });
  assert.equal(dark.svgCount,light.svgCount);
  assert.equal(dark.theme,'dark');
  assert.notEqual(dark.primaryStroke,light.primaryStroke);
  assert.notEqual(dark.paper,light.paper);
  assert.equal(dark.markup,light.markup,'theme toggle must not replace or regenerate any SVG');
  assert.equal(dark.buttonText,'Light mode');
  assert.equal(dark.pressed,'true');
  await page.screenshot({path:join(out,'browser-'+width+'-dark.png'),fullPage:true});
  assert.deepEqual(errors,[]);
  assert.deepEqual(network,[]);
  report.push({
   width,svgCount:light.svgCount,duplicateIds:light.duplicateIds,broken:light.broken,clipped:light.clipped,
   horizontalOverflow:light.horizontalOverflow,toggleCount:light.toggleCount,
   themeColorsChanged:dark.primaryStroke!==light.primaryStroke&&dark.paper!==light.paper,
   sameSvgMarkup:dark.markup===light.markup,errors,network
  });
  await page.close();
 }
}finally{await browser.close()}
writeFileSync(join(out,'browser-report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
