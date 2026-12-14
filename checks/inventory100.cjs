const fs=require('node:fs'),path=require('node:path');
const sdkPath=path.resolve(process.argv[2]||'sdk');
const sdk=require(sdkPath),{studies,readStudy}=require(sdkPath+'/studies.cjs');
const {chromium}=require('../sdk/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch();
 const rows=[];
 try{
  const page=await browser.newPage({offline:true,viewport:{width:720,height:450}});
  for(const item of studies){
   const {key,mode='interactive-svg'}=item;
   const source=readStudy(key);
   const row={key,mode,source};rows.push(row);
   try{
    const {artifact}=sdk.createRevision(source,{format:mode});
    if(mode!=='interactive-svg'){row.control='none';continue}
    const file=path.resolve('output/100/current-inventory.svg');
    fs.writeFileSync(file,artifact);
    await page.goto(require('node:url').pathToFileURL(file).href);
    const state=await page.evaluate(()=>{
     const svg=document.documentElement,s=svg.mathDiagram?.snapshot?.();
     if(document.querySelector('parsererror'))throw Error('Malformed SVG');
     const count=sel=>svg.querySelectorAll(sel).length;
     const handles=Math.max(count('.halo'),s?.handles?.length||0,count('[data-handle]'));
     const lab=svg.querySelector('[data-lab]')?.getAttribute('data-lab');
     const plane=!!count('[data-plane]');
     const camera=!!(s?.camera||s?.observations?.camera||plane||count('[data-material-mode]')||['level3','frenet','tangentPlane'].includes(lab));
     return {handles,lab,plane,camera,viewport:!!count('#md-viewport'),pointer:!!svg.onpointerdown};
    });
    const observations=sdk.sampleDrawing(source,0).observations;
    state.camera=!!(state.camera||observations.camera||/^space\(\)/.test(source));
    const viewport=()=>page.evaluate(()=>[document.documentElement.getAttribute('viewBox'),document.querySelector('#md-viewport')?.getAttribute('transform'),document.documentElement.mathDiagram?.snapshot?.()?.viewport?.zoom].join('|'));
    const before=await viewport();
    await page.mouse.move(260,175);await page.mouse.wheel(0,-120);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    state.zoomObserved=await viewport()!==before;
    Object.assign(row,state);
    row.control=[state.handles?'handles':'',state.camera?'camera':'',state.plane?'plane':'',state.pointer?'gesture':'',state.zoomObserved?'zoom':''].filter(Boolean).join(', ')||'check event listeners';
   }catch(e){row.error=e.message.slice(0,180)}
  }
  fs.unlinkSync('output/100/current-inventory.svg');
  fs.writeFileSync('output/100/controls.json',JSON.stringify(rows,null,2));
  console.log(rows.length,'studies',rows.filter(r=>r.error).length,'errors',rows.filter(r=>r.control==='check event listeners').length,'unclassified');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
