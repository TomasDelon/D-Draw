// Run one regular SVG document per recipe, then mount all four inline.
import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {generateDiagram,renderInlinePage}=require('./index.cjs');
const dir=new URL('./output/engine/',import.meta.url);
mkdirSync(dir,{recursive:true});
const profile={
 palette:{light:{primary:'#9c294e',secondary:'#0a6567',tertiary:'#4536a9',ink:'#121a29',paper:'#fffdef'}},
 geometry:{strokeScale:1.2,pointScale:1.1,dashScale:1.2},typography:{math:'mono'},
 interaction:{zoom:false,hover:false,snapping:'never'},animation:{reducedMotion:'always'}
};
const cases=[
 ['triangle',{x:2.03,side:'AB'},'x','Base AB'],
 ['vector',{angle:-.45,vectorX:-1.2},'vectorX','Negative component'],
 ['secant',{h:.41},'h','Half unit'],
 ['sphere',{height:.61},'height','Top view']
];
for(const [id] of cases){
 const options={mode:'compiled',posterQuality:'preview',profile};
 writeFileSync(new URL(id+'.svg',dir),generateDiagram(id,options).svg);
}
const all=renderInlinePage(cases.map(c=>c[0]),{profile,posterQuality:'preview'}).html;
const inlineURL=new URL('inline.html',dir);
writeFileSync(inlineURL,all);
const results={};
for(const name of process.argv.length>2?process.argv.slice(2):['chromium','firefox','webkit']){
 let browser;
 const errors=[],requests=[],passed=[];
 try{
  const executablePath=process.env[name.toUpperCase()+'_PATH'];
  browser=await pw[name].launch({headless:true,...(executablePath?{executablePath}:{})});
  const context=await browser.newContext({viewport:{width:900,height:680}});
  await context.route(/^https?:/,r=>{requests.push(r.request().url());return r.abort()});
  const page=await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror',e=>errors.push(e.message));
  for(const [id,patch,key,preset] of cases){
   await page.goto(new URL(id+'.svg',dir).href);
   await page.waitForFunction(()=>document.documentElement.mathDiagram||document.documentElement.hasAttribute('data-md-error'));
   const report=await page.evaluate(({patch,key,preset})=>{
    const root=document.documentElement,api=root.mathDiagram;
    if(!api)throw Error(root.getAttribute('data-md-error'));
    const initial=api.snapshot(),beforeHistory=api.historyState();
    const invalid=[{[key]:Infinity},{[key]:NaN},{[key]:99},{[key]:'0'},{rogue:2},[],null,Object.defineProperty({},key,{get(){return 2}})];
    const rejected=invalid.filter(v=>{try{api.setParameters(v);return false}catch{return true}}).length;
    const after=api.snapshot(),afterHistory=api.historyState();
    const edit=api.setParameters(patch),svg=api.exportSVG();
    const validExport=!/<script|NaN|Infinity/.test(svg)&&!new DOMParser().parseFromString(svg,'image/svg+xml').querySelector('parsererror');
    const colors=['#fffdef','#121a29','#4536a9'].every(c=>svg.includes(c));
    const undo=api.undo(),redo=api.redo(),zoom=api.zoomIn().viewport.zoom;
    const chosen=api.applyPreset(preset),reset=api.reset();
    return {initial,beforeHistory,rejected,after,afterHistory,edit,validExport,colors,undo,redo,zoom,chosen,reset};
   },{patch,key,preset});
   assert.equal(report.rejected,8,id);
   assert.deepEqual(report.beforeHistory,report.afterHistory);
   assert.deepEqual(report.initial,report.after);
   assert.deepEqual(report.edit.parameters,{...report.initial.parameters,...patch});
   assert.deepEqual(report.undo,report.initial);
   assert.deepEqual(report.redo,report.edit);
   assert.equal(report.zoom,1);
   assert.equal(report.validExport,true);
   assert.equal(report.colors,true,id+' export');
   assert.notDeepEqual(report.chosen.parameters,report.edit.parameters);
   assert.deepEqual(report.reset,report.initial);
   const handle=page.locator('#md-handle-'+key);
   const b=await handle.boundingBox();
   await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
   const cue=await page.evaluate(()=>!!document.querySelector('[data-polish-target]'));
   assert.equal(cue,false,id+' disabled hover');
   await page.evaluate(()=>document.documentElement.mathDiagram.destroy());
   assert(await page.evaluate(()=>!document.documentElement.mathDiagram&&!document.documentElement.mathDiagrams&&
    !document.querySelector('#md-viewport,#md-readout')&&document.querySelector('#md-poster').getAttribute('display')!=='none'));
   passed.push(id);
  }
  const inlinePage=await context.newPage();
  inlinePage.on('pageerror',e=>errors.push(e.message));
  await inlinePage.goto(inlineURL.href);
  const inline=await inlinePage.evaluate(()=>{
   if(diagrams.some(d=>d.mode!=='interactive'))throw Error(diagrams.map(d=>d.error).join(' '));
   const before=diagrams.map(d=>d.api.snapshot());
   diagrams[0].api.setParameters({x:2});
   const after=diagrams.map(d=>d.api.snapshot());
   diagrams.forEach(d=>d.destroy());
   return {before,after};
  });
  assert.equal(inline.after[0].parameters.x,2);
  assert.deepEqual(inline.before.slice(1),inline.after.slice(1));
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  results[name]={version:browser.version(),passed,inline:4,rejected:32,errors,requests};
 }catch(error){results[name]={passed,errors,requests,failure:String(error.stack||error).slice(0,1800)};process.exitCode=1}
 finally{await browser?.close()}
}
writeFileSync(new URL('browser.json',dir),JSON.stringify(results,null,2)+'\n');
console.log(JSON.stringify(results,null,2));
