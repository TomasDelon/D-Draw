const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const sources=['derivative((x^3-3*x)/2,-2.2,2.2)','pendulum(65,1,.4,4,.04,9.81,1)','complexMap(sqrt,1,0,1,pi,continuation)']
;(async()=>{
 const b=await chromium.launch()
 try{
  const page=await b.newPage({offline:true})
  for(const source of sources)for(const once of [false,true]){
   const r=sdk.createRevision(source+(once?'.once()':''),{format:'animated-svg'})
   sdk.rebuildRevision(r.manifest)
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(r.artifact).toString('base64'))
   const frames=await page.evaluate(()=>{
    const s=document.documentElement;s.pauseAnimations()
    const groups=[...s.querySelectorAll('g[visibility]')]
    return [0.01,3.01,6.01,9.01,11.99,12.01,15.01].map(t=>{
     s.setCurrentTime(t)
     return groups.flatMap((g,i)=>getComputedStyle(g).visibility==='visible'?[i]:[])
    })
   })
   assert.deepEqual(frames,(once?[0,72,144,144,144,144,144]:[0,72,144,72,1,0,72]).map(i=>[i]))
  }
 }finally{await b.close()}
})()
