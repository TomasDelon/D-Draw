const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {createRevision,shareRevision,recoverRevision}=require('./index.cjs');
const source='tangent(sin,0);move(P,2)';
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true});
  for(const format of ['static-svg','interactive-svg','animated-svg']){
   const {manifest,artifact}=createRevision(source,{format});
   const file=shareRevision(manifest,artifact);
   assert.equal(recoverRevision(file).manifest.revisionId,manifest.revisionId);
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(file).toString('base64'));
   if(format==='interactive-svg')await page.waitForSelector('svg[data-theme]');
   for(const width of [365,720,320]){
    await page.setViewportSize({width,height:480});
    const box=await page.locator('svg').first().boundingBox();
    assert.equal(box.width,format==='interactive-svg'?width:Math.min(width,640));
    const [x,y,w,h]=await page.evaluate(()=>{
     const m=document.documentElement.getScreenCTM();
     return [m.e,m.f,m.a*640,m.d*360];
    });
    assert.ok(x>=-0.01&&y>=-0.01&&x+w<=width+.01&&y+h<=480.01);
    assert.ok(Math.abs(h-w*360/640)<.01);
   }
   console.log(format,'responsive at 365, 720 and 320 px');
  }
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
