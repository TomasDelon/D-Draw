const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {arrows}=require('../sdk/test-depth-runs.cjs')
const single='model();P=dot(0,0);Q=dot(.05,0);V=vector(P,Q);B=dot(1,1);show(V,B)'
;(async()=>{
 const browser=await chromium.launch()
 try{
  for(const [width,theme] of [[365,'dark'],[800,'light']]){
   const page=await browser.newPage({offline:true,viewport:{width,height:520}})
   for(const [source,heads] of [[single,1],[arrows,8]]){
    const svg=sdk.createRevision(source,{theme,format:'animated-svg'}).artifact
    assert.doesNotMatch(svg,/<script/)
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
    for(const phase of [0,.01,.35,.7,.84,.99,1]){
     const visible=await page.evaluate(t=>{
      const root=document.documentElement
      root.pauseAnimations()
      root.setCurrentTime(t*6)
      return [...root.querySelectorAll('path[d$="Z"]')].map(e=>{
       let a=1
       for(;e;e=e.parentElement)a*=+getComputedStyle(e).opacity
       return a
      })
     },phase)
     assert.equal(visible.length,heads)
     const expected=Math.max(0,Math.min(1,phase/.7,(1-phase)/.15))
     for(const a of visible)assert.ok(Math.abs(a-expected)<.001,JSON.stringify({phase,expected,a}))
    }
   }
   await page.close()
  }
  console.log('Single and dense vector visibility matched all 28 playback samples including both seams')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
