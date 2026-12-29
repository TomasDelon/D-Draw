'use strict'
// Hold completed bitmaps while moving the camera. Release them in reverse
// order to reproduce out-of-order work without relying on machine speed.
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const sdk=require('../sdk'),rows=require('../gallery/full.cjs').inventory()
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const id of ['scene-membrane','world-membrane-modes']){
   const {source}=rows.find(r=>r.id===id)
   const {artifact}=sdk.createRevision(source,{format:'interactive-svg',theme:'dark'})
   const url='data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64')
   const p=await b.newPage({offline:true,viewport:{width:720,height:540}})
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.setDefaultTimeout(5000)
   await p.addInitScript(()=>{
    Object.defineProperty(navigator,'hardwareConcurrency',{value:4})
    window.ready=0;window.framesHeld=[]
    window.Worker=class extends Worker{
     set onmessage(handler){
      super.onmessage=e=>{
       if(e.data)framesHeld.push(()=>handler(e))
       else{handler(e);ready++}
      }
     }
    }
    performance.now=()=>0
    window.requestAnimationFrame=f=>{window.step=f;return 1}
    window.read=()=>document.querySelector('canvas').toDataURL()
   })
   await p.goto(url)
   await p.evaluate(()=>step(0))
   await p.waitForFunction(n=>ready===n,id==='scene-membrane'?2:1,{polling:20})
   await p.evaluate(()=>step(550))
   await p.waitForFunction(()=>framesHeld.length===1,undefined,{polling:20})
   const rendered=await p.evaluate(()=>{framesHeld.pop()();return read()})
   await p.evaluate(()=>{step(650);step(700)})
   await p.waitForFunction(n=>framesHeld.length===n,id==='scene-membrane'?2:1,{polling:20})
   await p.keyboard.press('ArrowRight')
   const stable=await p.evaluate(()=>{
    step(750)
    const current=read()
    while(framesHeld.length)framesHeld.pop()()
    return current===read()
   })
   assert(stable,'An old frame replaced the new camera')
   await p.addInitScript(()=>{window.Worker=class{constructor(){throw Error('disabled')}}})
   await p.reload()
   const local=await p.evaluate(()=>{step(0);step(550);return read()})
   assert(local===rendered,id+' worker and local raster differ')
   assert.deepEqual(errors,[])
   console.log(id,'worker pixels, stale replies and restricted worker fallback passed')
   await p.close()
  }
 }finally{await b.close()}
})()
