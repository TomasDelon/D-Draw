const sdk=require(process.env.DDRAW_SDK||'../sdk'),fs=require('node:fs')
const {chromium}=require('../sdk/node_modules/playwright')
const sources=require('../sdk/examples/verification/composition.json')
const stats={}
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:800,height:480}})
  for(const name of ['Metric','Linked','Contact','Depth','Section']){
   const source=sources[name],format=name==='Metric'?'static-svg':'interactive-svg'
   const times=[]
   let svg
   for(let i=0;i<14;i++){
    const t=performance.now()
    svg=sdk.generateDiagram(source,{format}).svg
    if(i>2)times.push(performance.now()-t)
   }
   stats[name]={medianWarmMs:+times.sort((a,b)=>a-b)[5].toFixed(2),bytes:Buffer.byteLength(svg)}
   if(format==='static-svg')continue
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
   const target=name==='Linked'?page.locator('[data-handle]'):page.locator('svg')
   const box=await target.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2
   await page.mouse.move(x,y);await page.mouse.down()
   await page.evaluate(()=>{
    const group=document.querySelector('[data-stage],[data-field]')
    window.times=[]
    new MutationObserver(()=>window.times.push(performance.now())).observe(group,{childList:true,attributes:true,subtree:true})
   })
   for(let i=1;i<=55;i++)await page.mouse.move(x-i*2,y+Math.sin(i/15)*42)
   await page.mouse.up()
   const times2=await page.evaluate(()=>window.times)
   if(times2.length<10)throw Error('Insufficient redraws for '+name)
   const dt=times2.slice(1).map((t,i)=>t-times2[i]).sort((a,b)=>a-b)
   Object.assign(stats[name],{draws:times2.length,medianInterval:+dt[Math.floor(dt.length*.5)].toFixed(1),p95Interval:+dt[Math.floor(dt.length*.95)].toFixed(1)})
  }
  console.log(JSON.stringify(stats,null,2))
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.message.slice(0,250));process.exitCode=1})
