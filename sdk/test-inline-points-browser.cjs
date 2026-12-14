const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const sdk=require(path.resolve(process.argv[2]||__dirname));
const source=fs.readFileSync(path.join(__dirname,'examples/verification/medians.dd'),'utf8').trim();
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const [width,theme] of [[365,'light'],[720,'dark']]){
   const page=await browser.newPage({offline:true,viewport:{width,height:Math.ceil(width*9/16)}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   for(const format of ['interactive-svg','animated-svg']){
    const {manifest,artifact}=sdk.createRevision(source,{format,theme});
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(sdk.shareRevision(manifest,artifact)).toString('base64'));
    if(format==='interactive-svg'){
     const marker=page.locator('.halo');
     await marker.first().waitFor({timeout:3000});
     assert.equal(await marker.count(),1);
     for(const [x,sign] of [[.13,-1],[.87,1]]){
      const b=await marker.boundingBox();
      await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
      await page.mouse.down();await page.mouse.move(width*x,width*.23,{steps:10});await page.mouse.up();
      const {M,G,C}=await page.evaluate(()=>document.documentElement.mathDiagram.snapshot().observations.points);
      assert.ok(C[0]*sign>4&&Math.abs(C[0])<=5.5);
      assert.deepEqual(M,[0,0]);
      for(const i of [0,1])assert.ok(Math.abs(3*G[i]-C[i])<1e-8);
     }
    }else{
     const error=await page.evaluate(()=>{
      const svg=document.documentElement;
      svg.pauseAnimations();
      const vertices=svg.querySelector('polygon').animatedPoints;
      const lines=[...svg.querySelectorAll('line')];
      let worst=0;
      for(let i=0;i<=144;i++){
       svg.setCurrentTime(7*i/144);
       lines.forEach((line,j)=>{
        const a=vertices.getItem((j+1)%3),b=vertices.getItem((j+2)%3);
        worst=Math.max(worst,Math.hypot(line.x2.animVal.value-(a.x+b.x)/2,line.y2.animVal.value-(a.y+b.y)/2));
       });
      }
      return worst;
     });
     assert.ok(error<.01,'median endpoint drift '+error);
     console.log(width,theme,'drag, centroid and 145 playback phases, max error',error);
    }
   }
   assert.deepEqual(errors,[]);await page.close();
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err.stack.slice(0,500));process.exitCode=1});
