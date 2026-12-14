// Run after originals-export.cjs. Exercise native SVG playback offline.
const {chromium}=require('../sdk/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const entries=require('../output/collection/figures/index.json');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true});
  for(const item of entries.filter(x=>x.motion)){
   const file=__dirname+'/../output/collection/figures/'+item.key.slice(8)+'/animated.svg';
   await page.goto(pathToFileURL(file).href);
   const states=await page.evaluate(()=>{
    const root=document.documentElement;
    root.pauseAnimations();
    const frames=[...root.querySelectorAll('g[display]')].filter(el=>el.querySelector(':scope > animate[attributeName=display]'));
    return [0,1.8,3.8,5.9].map(t=>{
     root.setCurrentTime(t);
     if(frames.length){
      const active=frames.filter(el=>getComputedStyle(el).display!=='none');
      if(active.length!==1)throw Error('Expected one visible frame');
      return frames.indexOf(active[0]);
     }
     const m=root.querySelector('animateTransform').parentNode.transform.animVal.getItem(0).matrix;
     return [m.a,m.e,m.f];
    });
   });
   assert.ok(new Set(states.map(JSON.stringify)).size>1,item.key);
   console.log(item.key);
  }
 }finally{await browser.close()}
})();
