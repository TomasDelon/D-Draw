const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(process.env.DDRAW_SDK||'../output/100/build/package');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true});
  for(const name of ['Euler','Tangents','Incircle','Mirror','Series']){
   const {manifest}=sdk.recoverRevision(fs.readFileSync('output/100/'+name+'-interactive.svg','utf8'));
   for(const theme of ['light','dark']){
    const {artifact}=sdk.createRevision(manifest.source.input,{format:'interactive-svg',theme});
    for(const width of [320,365,720,1200]){
     await page.setViewportSize({width,height:Math.ceil(width*9/16)});
     await page.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'));
     const result=await page.evaluate(async()=>{
      await document.fonts.ready;
      const root=document.documentElement,m=root.getScreenCTM(),bounds=root.getBoundingClientRect();
      const clipped=[];
      for(const node of root.querySelectorAll('path,line,polygon,polyline,circle,text')){
       if(node.closest('defs,marker,clipPath,[opacity="0"],.halo'))continue;
       const box=node.getBoundingClientRect();
       if(!box.width&&!box.height)continue;
       if(box.left<bounds.left-1||box.right>bounds.right+1||box.top<bounds.top-1||box.bottom>bounds.bottom+1)clipped.push(node.outerHTML.slice(0,65));
      }
      return {clipped,uniform:Math.abs(m.a-m.d)<1e-6};
     });
     if(width===365||width===720)await page.screenshot({path:'output/100/'+name+'-'+theme+'-'+width+'.png'});
     assert.ok(result.uniform);
     assert.deepEqual(result.clipped,[],name+' '+theme+' '+width+' '+result.clipped.slice(0,2));
    }
   }
   console.log(name,'passed');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,480));process.exitCode=1});
