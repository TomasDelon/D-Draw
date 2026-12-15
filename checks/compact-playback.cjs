const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const engine=require('../sdk/node_modules/playwright')[process.env.STUDIO_BROWSER||'chromium']
const {pathToFileURL}=require('node:url')
const source=require('../sdk/test-compact-motion.cjs')
async function run(){
 const browser=await engine.launch()
 try{
  const page=await browser.newPage({offline:true})
  const pair=[false,true].map(compress=>sdk.createRevision(source,{format:'animated-svg',compress}))
  await page.setContent(pair.map(r=>r.artifact).join(''))
  const result=await page.evaluate(()=>{
   const roots=Array.from(document.querySelectorAll('svg'))
   const duration=roots[0].querySelector('animate').getSimpleDuration()
   const paths=roots.map(root=>{
    root.pauseAnimations()
    return Array.from(root.querySelectorAll('animate[attributeName=d]'),n=>n.parentElement)
   })
   let delta=0,probes=0,moved=0
   const x0=paths[1][1].getPointAtLength(120).y
   for(let i=0;i<=192;i++){
    for(const root of roots)root.setCurrentTime(duration*i/192)
    for(let k=0;k<paths[0].length;k++){
     const a=paths[0][k],b=paths[1][k],length=a.getTotalLength()
     delta=Math.max(delta,Math.abs(length-b.getTotalLength()))
     for(let j=0;j<=32;j++){
      const left=a.getPointAtLength(length*j/32),right=b.getPointAtLength(length*j/32)
      delta=Math.max(delta,Math.hypot(left.x-right.x,left.y-right.y));probes++
     }
    }
    moved=Math.max(moved,Math.abs(paths[1][1].getPointAtLength(120).y-x0))
   }
   return {delta,probes,moved}
  })
  console.log(engine.name(),pair.map(r=>Buffer.byteLength(r.artifact)),result)
  assert.ok(result.probes>=19000&&result.moved>5&&result.delta<.05)
  if(engine.name()==='chromium'){
   await page.goto(pathToFileURL(require('node:path').resolve('sdk/output/studio/index.html')).href)
   const saved=await page.evaluate(text=>window.dd.recover(text),sdk.shareRevision(pair[1].manifest,pair[1].artifact))
   assert.equal(saved.revisionId,pair[1].manifest.revisionId)
   console.log('Compact animation recovered in Studio')
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
