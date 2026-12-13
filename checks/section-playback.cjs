const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const engine=require('../sdk/node_modules/playwright')[process.env.STUDIO_BROWSER||'chromium'];
const sdk=require('../sdk');
const old=require(path.resolve(process.argv[2]||'output/v2/extracted/sdk'));
async function main(){
 const browser=await engine.launch({executablePath:engine.name()==='chromium'?process.env.CHROMIUM_PATH:undefined});
 const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'dd-check-'));
 try{
  const page=await browser.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:/,r=>r.abort());
  const samples=['space();S=sphere(3);H=plane(1,1,1,1);cut(S,H).radius','space();A=(1,1,1);B=(-1,0,1);segment(A,B);names()'];
  for(const [index,source] of samples.entries()){
   const options={format:'animated-svg'};
   const prior=old.createRevision(source,options);
   const archive=old.shareRevision(prior.manifest,prior.artifact);
   const r=sdk.createRevision(source,options);
   assert.deepEqual(sdk.recoverRevision(archive),prior);
   assert.throws(()=>sdk.recoverRevision(archive.replace('<title>','<title>edited')));
   await page.goto(pathToFileURL(path.resolve('sdk/output/studio/index.html')).href);
   const recovered=await page.evaluate(a=>dd.recover(a),archive);
   assert.equal(recovered.input,source);
   const file=path.join(dir,index+'.svg');
   fs.writeFileSync(file,r.artifact);
   await page.goto(pathToFileURL(file).href);
   const exact=Array.from({length:97},(_,i)=>sdk.sampleDrawing(source,i/96).svg);
   const max=await page.evaluate(frames=>{
    const svg=document.documentElement;
    svg.pauseAnimations();
    let worst=0;
    for(const [i,source] of frames.entries()){
     svg.setCurrentTime(i/16);
     const ref=new DOMParser().parseFromString(source,'image/svg+xml');
     const polygon=svg.querySelector('polygon[vector-effect]');
     if(polygon){
      const ring=ref.querySelectorAll('polygon')[4];
      for(const j of [0,19,48,72]){
       const p=polygon.points.getItem(j).matrixTransform(polygon.getCTM()).matrixTransform(svg.querySelector('g').getCTM().inverse());
       const q=ring.points.getItem(j);
       worst=Math.max(worst,Math.hypot(p.x-q.x,p.y-q.y));
      }
     }else{
      const labels=svg.querySelectorAll('text');
      if(!labels.length)throw Error('Missing labels');
      labels.forEach((el,k)=>{
       const q=ref.querySelectorAll('text')[k];
       worst=Math.max(worst,Math.hypot(el.x.animVal.getItem(0).value-Number(q.getAttribute('x')),el.y.animVal.getItem(0).value-Number(q.getAttribute('y'))));
      });
     }
    }
    return worst;
   },exact);
   console.log(engine.name(),index,prior.artifact.length,r.artifact.length,max);
   // Firefox seeks SMIL on millisecond boundaries. Budget a fifth of a viewBox unit.
   assert.ok(max<.2);
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();fs.rmSync(dir,{recursive:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1});
