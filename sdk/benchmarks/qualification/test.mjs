// Independent oracles for three frozen, separately authored submissions.
// Run from sdk using npm run test:qualification. No network or model required.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {generateDiagram,validateStaticSubset}=require('../../index.cjs');
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const out=new URL('../../output/qualification/',import.meta.url);
mkdirSync(out,{recursive:true});
const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
const digest=src=>createHash('sha256').update(src).digest('hex');
const sources={
 cubic:'0490e0da2f43ac9f98aa78ff91be3a1f2194f5bc95af3bbca7c6146673b2bbc0',
 shear:'e7b306e85b31229d87905960f88569f127e7dc52ab064123c88d594e8c9742b5',
 binomial:'f858d83efbd9f2cce2e9b749740f4641c0d334cd65373d44babe5f045a858201'
};
const docs=[];
for(const [key,sha] of Object.entries(sources)){
 const direct=key==='binomial',src=read(key+(direct?'/authored.svg':'/spec.json'));
 assert.equal(digest(src),sha,'Review changed submission before updating '+key);
 const input=direct?{...JSON.parse(read(key+'/manifest.json')),svg:src}:JSON.parse(src);
 if(direct)assert.equal(generateDiagram({kind:'binomial-mass',n:4}).status,'needs-direct-authoring');
 const start=performance.now();
 // Frozen artwork attests to the original label timing. Keep its manifest unchanged.
 const {svg,mode,status,validation}=generateDiagram(input,direct?{profile:{animation:{labelMs:48}}}:{});
 assert.equal(status,'ready');assert.equal(mode,direct?'direct':'compiled');
 if(direct){assert.equal(svg,src);assert.deepEqual(validation.reviewWarnings,[])}
 const url=new URL(key+'.svg',out);
 writeFileSync(url,svg);
 docs.push({key,sha,mode,url:url.href,bytes:Buffer.byteLength(svg),generateMs:+(performance.now()-start).toFixed(2)});
}
// These checks run in the SVG document. Observe both numeric state and rendered output.
function sweep(key){
 const api=document.documentElement.mathDiagram;
 const q=s=>document.querySelector(s);
 const check=(v,w,t=1e-8)=>{if(!(Math.abs(v-w)<=t))throw Error(key+': '+v+' != '+w)};
 let checked=0;
 if(key==='cubic'){
  const pairs=[];
  for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++)pairs.push([i/2,j/2]);
  pairs.push([1.5,1.5+1e-12],[1.5,1.5-1e-12]);
  for(const [a,b] of pairs){
   const o=api.setParameters({A:a,B:b}).observations;
   const m=(a*a+a*b+b*b)/4-1;
   check(o.secantSlopes[0],m);check(o.slopes.A,3*a*a/4-1);
   check(o.points.B[1],b**3/4-b);
   const line=q('#canvas line[data-link="construction-0"]');
   const [x,y,u,v]=['x1','y1','x2','y2'].map(k=>Number(line.getAttribute(k)));
   check((y-v)/(u-x),m);
   const term=q('#md-readout [data-term="construction-0"]');
   check(Number(term.lastElementChild.textContent.replace('−','-')),m,.000050001);
   const [A,B]=['A','B'].map(k=>q('[data-label-id="point-'+k+'"]').getBoundingClientRect());
   if(Math.min(A.right,B.right)>Math.max(A.left,B.left)+1&&Math.min(A.bottom,B.bottom)>Math.max(A.top,B.top)+1)
    throw Error('Overlapping point labels at '+a+','+b);
   checked++;
  }
 }else if(key==='shear'){
  for(let i=0;i<=6;i++)for(let j=0;j<=8;j++){
   const x=.5+i/4,y=1+j/4,{points,quantities}=api.setParameters({CX:x,CY:y}).observations;
   check(points.D[0],x+y);check(points.D[1],y);check(points.H[0],x);check(points.H[1],0);
   for(let k=0;k<2;k++)check(quantities['quantity-'+k],1.5*y);
   const areas=Array.from(document.querySelectorAll('#canvas polygon[data-link="original"],#canvas polygon[data-link="sheared"]'),n=>{
    const [a,b,c]=Array.from(n.points);
    return (b.x-a.x)*(a.y-c.y)-(b.y-a.y)*(a.x-c.x);
   });
   check(areas.length,2);check(areas[0],areas[1],.01);checked++;
  }
 }else{
  const handle=q('#bin-marker');
  const press=key=>handle.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
  press('Home');
  for(let i=0;i<=100;i++){
   if(i)press('ArrowRight');
   const p=i/100,s=api.snapshot();check(s.p,p);check(s.mean,4*p);
   // Independent Bernoulli convolution instead of the author's binomial coefficients.
   let pmf=[1];
   for(let j=0;j<4;j++)pmf=Array.from({length:j+2},(_,k)=>(1-p)*(pmf[k]||0)+p*(pmf[k-1]||0));
   check(s.probabilities.reduce((a,b)=>a+b,0),1);
   check(+handle.getAttribute('cx'),100+400*p);
   check(+q('#bin-mean').textContent,4*p);
   for(let k=0;k<5;k++){
    check(s.probabilities[k],pmf[k]);
    check(+q('#bin-prob-'+k).textContent,pmf[k],.000050001);
    check(+q('#bin-bar-'+k).getAttribute('height'),224*pmf[k]);
   }
   checked++;
  }
 }
 api.reset();return checked;
}
const chosen=process.argv.slice(2);
for(const name of chosen.length?chosen:['chromium','firefox','webkit']){
 assert(['chromium','firefox','webkit'].includes(name));
 const executablePath=process.env[name.toUpperCase()+'_PATH'];
 const browser=await pw[name].launch({headless:true,args:name==='chromium'?['--disable-gpu']:[],executablePath});
 const report={version:browser.version(),cases:[],errors:[],network:[]};
 try{
  const page=await browser.newPage({viewport:{width:850,height:520},reducedMotion:'reduce',serviceWorkers:'block'});
  const poster=await browser.newPage({viewport:{width:360,height:280},javaScriptEnabled:false});
  for(const p of [page,poster]){
   p.setDefaultTimeout(5000);
   p.on('pageerror',e=>report.errors.push(e.message));
   await p.route(/^https?:/,r=>{report.network.push(r.request().url());return r.abort()});
  }
  for(const {url,...record} of docs){
   const {key,mode}=record;
   await page.goto(url);
   await page.waitForFunction(()=>document.documentElement.mathDiagram);
   const capture=async label=>{
    if(name!=='chromium')return;
    // A standalone document can expose its API before the first composited frame.
    for(let attempt=0;attempt<3;attempt++){
     await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
     try{return await page.screenshot({path:fileURLToPath(new URL(label+'.png',out))})}
     catch(e){
      if(attempt===2||!e.message.includes('Unable to capture screenshot'))throw e;
      await page.waitForTimeout(150*(attempt+1));
     }
    }
   };
   await capture(key);
   const api=(method,arg)=>page.evaluate(([m,a])=>document.documentElement.mathDiagram[m](a),[method,arg]);
   const initial=await api('snapshot');
   const states=await page.evaluate(sweep,key);
   if(key==='cubic'){
    await api('setParameters',{A:-1,B:-1});
    await capture('coincidence');
   }
   await api('reset');
   const target={cubic:'[data-control="B"]',shear:'[data-control="C"]',binomial:'#bin-marker'}[key];
   const handle=page.locator(target).first();
   const [x,y]=await handle.evaluate(n=>{
    const pt=new DOMPoint(+n.getAttribute('cx'),+n.getAttribute('cy')).matrixTransform(n.getScreenCTM());
    return [pt.x,pt.y];
   });
   await page.mouse.move(x,y);await page.mouse.down();
   await page.mouse.move(x-55,y+21,{steps:7});await page.mouse.up();
   const moved=await api('snapshot');assert.notDeepEqual(moved,initial);
   // A burst can have a queued final sample when the browser cancels a drag.
   // Use the actual captured pointer ID. No pending frame may reapply the edit.
   if(mode==='compiled'){
    await page.evaluate(()=>window.addEventListener('pointerdown',e=>window.dragId=e.pointerId,{once:true,capture:true}));
    const handleBox=await handle.boundingBox();
    await page.mouse.move(handleBox.x+handleBox.width/2,handleBox.y+handleBox.height/2);
    await page.mouse.down();
    try{
     await page.evaluate(async()=>{
      const svg=document.querySelector('#canvas'),id=window.dragId;
      if(!svg.hasPointerCapture(id))throw Error('No active drag');
      const send=(type,x)=>svg.dispatchEvent(new PointerEvent(type,{pointerId:id,pointerType:'mouse',clientX:x,clientY:170,buttons:1,bubbles:true}));
      for(let i=0;i<24;i++)send('pointermove',170+5*i);
      send('pointercancel',300);
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
     });
    }finally{await page.mouse.up()}
    assert.deepEqual(await api('snapshot'),moved);
   }
   await api('undo');assert.deepEqual(await api('snapshot'),initial);
   await api('redo');assert.deepEqual(await api('snapshot'),moved);
   await handle.focus();await page.keyboard.press('ArrowRight');
   assert.notDeepEqual(await api('snapshot'),moved);
   const exported=await api('exportSVG');
   validateStaticSubset(exported);
   const staticURL=new URL(key+'-static.svg',out);
   writeFileSync(staticURL,exported);
   for(const file of [url,staticURL.href]){
    await poster.goto(file);
    assert(await poster.locator('svg').first().isVisible());
    assert(await poster.locator('text').count()>=2);
    assert.equal(await poster.locator('[data-md-portable],[data-md-direct-ready],parsererror').count(),0);
   }
   report.cases.push({...record,states,drag:true,history:true,keyboard:true,staticSubset:true,noScript:true});
   console.log(name,key,mode,states,'states passed');
  }
  assert.deepEqual(report.errors,[]);assert.deepEqual(report.network,[]);
  report.passed=true;
 }finally{
  await browser.close();
  writeFileSync(new URL(name+'.json',out),JSON.stringify(report,null,2)+'\n');
 }
}
