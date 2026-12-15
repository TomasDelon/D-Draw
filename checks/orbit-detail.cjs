const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const examples=require('../sdk/examples/verification/composition.json')
const baseline=process.env.DDRAW_REFERENCE&&require(process.env.DDRAW_REFERENCE)
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:800,height:480}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
   const request=window.requestAnimationFrame.bind(window)
   window.sampleFrame=request
   window.costs=[]
   window.requestAnimationFrame=callback=>request(time=>{
    const start=performance.now()
    callback(time)
    window.costs.push([time,performance.now()-start])
   })
  })
  async function orbit(lib,name,source){
   const revision=lib.createRevision(source,{format:'interactive-svg',theme:'dark'})
   const svg=revision.artifact
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
   const original=await page.evaluate(()=>{
    window.first=document.querySelector('[data-depth="front"]')
    return document.querySelectorAll('path').length
   })
   await page.mouse.move(350,205)
   await page.mouse.down()
   const paths=[]
   for(let i=1;i<=60;i++){
    await page.mouse.move(350+4*i,205+140*Math.sin(i/15))
    if(i%10===0)paths.push(await page.evaluate(async()=>{
     await new Promise(resolve=>window.sampleFrame(resolve))
     return Array.from(document.querySelectorAll('path'),p=>p.getAttribute('d'))
    }))
   }
   await page.mouse.up()
   const {costs,stable}=await page.evaluate(()=>({costs:window.costs,stable:window.first===document.querySelector('[data-depth="front"]')}))
   assert.ok(costs.length>=50)
   assert.ok(paths[0].length>=original)
   assert.notDeepEqual(paths[0],paths.at(-1))
   const sorted=costs.map(p=>p[1]).sort((a,b)=>a-b)
   console.log(name,JSON.stringify({bytes:svg.length,frames:sorted.length,median:sorted[Math.floor(sorted.length/2)],p95:sorted[Math.floor(sorted.length*.95)],stable}))
   return {paths,stable,revision}
  }
  for(const [name,source] of [['Depth',examples.Depth],['Dense',examples.Depth.replace('model();','model();box(-3,3,-3,3,-3,3,22);')]]){
   const ref=baseline&&await orbit(baseline,'reference '+name,source)
   const result=await orbit(sdk,name,source)
   if(ref){
    assert.ok(JSON.stringify(result.paths)===JSON.stringify(ref.paths),'Visible or rear segments differ from reference during rotation')
    assert.ok(sdk.rebuildRevision(ref.revision.manifest).artifact===ref.revision.artifact)
   }
   assert.ok(result.stable,'Orbit replaced the front path during drag')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,400));process.exitCode=1})
