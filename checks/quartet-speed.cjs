'use strict'
// Dispatch-to-DOM cost, excluding compositing. Same camera gesture and clock for each pair.
const {chromium}=require('../sdk/node_modules/playwright')
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const sdk=require('../sdk')
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:720,height:540}})
  await page.addInitScript(()=>{
   let next
   window.requestAnimationFrame=f=>{next=f;return 1}
   window.step=t=>{const f=next;next=null;f?.(t)}
  })
  for(const [id,x,y] of [['lorenz',350,250],['caustic',177,294],['disk',242,350],['membrane',350,250]]){
   const src=fs.readFileSync(path.resolve(__dirname,'../sdk/examples/scenes',id+'.dd'),'utf8')
   const start=performance.now()
   sdk.createRevision(src,{format:'interactive-svg',theme:'dark'})
   console.log(id,'compile ms',Math.round(performance.now()-start))
   for(const file of ['gallery/prototypes/04-'+id+'.svg','output/quartet/'+id+'-interactive.svg']){
    const absolute=path.resolve(__dirname,'..',file)
    await page.goto(pathToFileURL(absolute).href)
    const result=await page.evaluate(({x,y})=>{
     let now=performance.now()
     const measure=fn=>{
      const samples=[]
      for(let i=0;i<60;i++){
       const start=performance.now()
       fn(i)
       window.step(now+=50)
       if(i>=10)samples.push(performance.now()-start)
      }
      samples.sort((a,b)=>a-b)
      return [samples[24],samples[47]].map(v=>+v.toFixed(2))
     }
     const play=measure(()=>{})
     const root=document.documentElement
     root.setPointerCapture=()=>{}
     const point=document.elementFromPoint(x,y)
     function send(type,dx,dy){
      point.dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:true,pointerId:1,clientX:x+dx,clientY:y+dy}))
     }
     send('pointerdown',0,0)
     const drag=measure(i=>send('pointermove',80*Math.sin(i/15),40*Math.sin(i/10)))
     send('pointerup',0,0)
     return {play,drag}
    },{x,y})
    console.log(file,fs.statSync(absolute).size,result)
   }
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
