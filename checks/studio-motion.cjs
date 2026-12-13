// Compare actual browser positions against the solver at and between SMIL keys.
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {drawingSampler}=require('../sdk/motion.cjs');
const {keys,readStudy}=require('../sdk/studies.cjs');
const {chromium}=require('../sdk/node_modules/playwright');
const root=path.resolve(process.argv[2]);
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 const results=[];
 try{
  const page=await browser.newPage({offline:true});
  for(const key of keys){
   const source=readStudy(key);
   if(source.startsWith('cut('))continue; // Tested separately at 2401 times per solid.
   const sampler=drawingSampler(source);
   const url=pathToFileURL(path.join(root,'drawings/light',key+'-animated.svg')).href;
   await page.goto(url);
   const series=await page.evaluate(()=>{
    const svg=document.documentElement;
    svg.pauseAnimations();
    const duration=document.querySelector('animate,animateTransform').getSimpleDuration();
    const points=Array.from(svg.querySelectorAll('circle'));
    return Array.from({length:193},(_,i)=>{
     svg.setCurrentTime(duration*i/192);
     return points.filter(p=>getComputedStyle(p).visibility==='visible').map(p=>[p.cx.animVal.value,p.cy.animVal.value]);
    });
   });
   let keyError=0,betweenError=0,samples=0;
   for(const [i,points] of series.entries()){
    const {svg}=sampler.sample(i/192);
    const expected=[...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g)].map(m=>m.slice(1).map(Number));
    assert.ok(expected.length,key);
    assert.equal(points.length,expected.length,key+' point count at '+i);
    for(const [j,[x,y]] of points.entries()){
     const error=Math.hypot(x-expected[j][0],y-expected[j][1]);
     if(i%2)betweenError=Math.max(betweenError,error);
     else keyError=Math.max(keyError,error);
     samples++;
    }
   }
   results.push({key,samples,keyError,betweenError});
  }
  console.log(JSON.stringify({version:browser.version(),results},null,2));
  for(const {key,keyError,betweenError} of results){
   assert.ok(keyError<.01,key+' keyframe drift '+keyError);
   assert.ok(betweenError<2,key+' interpolation drift '+betweenError);
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
