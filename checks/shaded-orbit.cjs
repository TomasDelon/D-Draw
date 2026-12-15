const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const ref=require(process.env.DDRAW_REFERENCE||'../output/frontier/build/package')
const cases=require('../sdk/examples/verification/frontier.json')
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:640,height:380}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
   const request=window.requestAnimationFrame.bind(window)
   window.cost=[]
   window.requestAnimationFrame=f=>request(t=>{
    const start=performance.now()
    f(t)
    window.cost.push(performance.now()-start)
   })
   window.settle=()=>new Promise(r=>request(r))
  })
  async function measure(lib,name){
   const {artifact}=lib.createRevision(cases[name],{format:'interactive-svg',theme:'dark'})
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'))
   await page.evaluate(()=>window.first=document.querySelector('[data-shade]'))
   await page.mouse.move(150,160);await page.mouse.down()
   const frames=[]
   for(let i=1;i<=45;i++){
    await page.mouse.move(150+i*6,160+110*Math.sin(i/9))
    if(i%9===0){
     await page.evaluate(()=>window.settle())
     frames.push(await page.screenshot())
    }
   }
   await page.mouse.up()
   const {cost,kept}=await page.evaluate(()=>({cost:window.cost,kept:window.first===document.querySelector('[data-shade]')}))
   cost.sort((a,b)=>a-b)
   assert.ok(cost.length>=40&&!frames[0].equals(frames.at(-1)))
   console.log(name,lib===ref?'reference':'current',cost.length,kept,'median',cost[Math.floor(cost.length*.5)].toFixed(1),'p95',cost[Math.floor(cost.length*.95)].toFixed(1))
   return {frames,kept}
  }
  for(const name of ['Knot','Cutaway','Sheets']){
   const a=await measure(ref,name),b=await measure(sdk,name)
   for(const [i,png] of a.frames.entries())assert.ok(png.equals(b.frames[i]),name+' pixels changed at sample '+i)
   assert.ok(b.kept,name+' discards existing mesh nodes during rotation')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,320));process.exitCode=1})
