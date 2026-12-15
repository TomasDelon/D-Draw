const assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(process.env.DDRAW_SDK||'../output/100/build/package');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true,viewport:{width:720,height:360}});
  for(const kind of ['sqrt','log'])for(const sign of [-1,1]){
   const s='complexMap('+kind+',1,0,'+sign+',pi,continuation)';
   const unit=sdk.sampleDrawing(s,0).observations.imagePixelsPerUnit;
   const {artifact}=sdk.createRevision(s,{format:'animated-svg'});
   assert.doesNotMatch(artifact,/<script|repeatCount="indefinite"/);
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'));
   const frames=await page.evaluate(()=>{
    const svg=document.documentElement;svg.pauseAnimations();
    return [0,1.5,3,4.5,6,6.1,12,0,6].map(t=>{
     svg.setCurrentTime(t);
     const dots=[...svg.querySelectorAll('circle[r="4"]')].filter(n=>n.cx.baseVal.value>360&&getComputedStyle(n).visibility==='visible');
     if(dots.length!==1)throw Error('Visible markers '+dots.length);
     return [t,dots[0].cx.animVal.value,dots[0].cy.animVal.value];
    });
   });
   for(const [t,x,y] of frames){
    const theta=sign*2*Math.PI*Math.min(1,t/6);
    const expected=kind==='sqrt'?[Math.cos(theta/2),Math.sin(theta/2)]:[0,theta];
    assert.ok(Math.hypot(x-540-expected[0]*unit,y-177+expected[1]*unit)<.02,JSON.stringify([t,x,y,expected]));
   }
   console.log(kind,sign,'continuation held and replayed');
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,200));process.exitCode=1});
