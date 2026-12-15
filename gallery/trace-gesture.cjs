'use strict'
const assert=require('node:assert/strict')
const measure=require('./paint-trace.cjs')
module.exports=async function traceGesture(page,{x,y,orbit}){
 const cdp=await page.context().newCDPSession(page),events=[]
 cdp.on('Tracing.dataCollected',({value})=>events.push(...value))
 const count=24
 await page.mouse.move(x,y)
 await page.mouse.down()
 await page.evaluate(async()=>{
  const stage=document.querySelector('[data-stage]')
  const position=()=>Array.from(stage.querySelectorAll('[data-handle]'),node=>
   node.getAttribute('cx')+','+node.getAttribute('cy')).join('|')
  let i=-1,last=position(),marked=false
  if(!last)throw Error('Missing handles')
  window.addEventListener('pointermove',()=>{
   performance.mark('dd-input-'+(++i))
   marked=false
  },true)
  new MutationObserver(()=>{
   const now=position()
   if(i>=0&&!marked&&last!==now){
    performance.mark('dd-change-'+i)
    marked=true
   }
   last=now
  }).observe(stage,{subtree:true,attributes:true,attributeFilter:['cx','cy'],childList:true})
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
 })
 await cdp.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing',transferMode:'ReportEvents'})
 try{
  for(let i=0;i<count;i++){
   const dx=orbit?6*(i+1):145*Math.sin((i+1)*.74)
   await page.mouse.move(x+dx,y+58*Math.sin((i+1)*.36))
   await page.evaluate(i=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
    performance.mark('dd-end-'+i)
    resolve()
   }))),i)
  }
 }finally{
  const done=new Promise(resolve=>cdp.once('Tracing.tracingComplete',resolve))
  await cdp.send('Tracing.end')
  assert.equal((await done).dataLossOccurred,false)
  await cdp.detach()
  await page.mouse.up()
 }
 const samples=measure(events,count)
 assert(samples.length>=6,'Too few changed poses: '+samples.length)
 const sorted=samples.slice().sort((a,b)=>a-b)
 const at=q=>sorted[Math.ceil(q*sorted.length)-1]
 return {pointerToPaint:{moves:count,samples,median:at(.5),p95:at(.95)}}
}
