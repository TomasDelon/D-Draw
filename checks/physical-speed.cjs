'use strict'
const fs=require('node:fs'),path=require('node:path')
const sdk=require('../sdk'),{chromium}=require('../sdk/node_modules/playwright')
const {gzipSync}=require('node:zlib')
const assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch()
 try{
  const p=await b.newPage({offline:true,viewport:{width:720,height:440}})
  console.log('Chromium',b.version())
  for(const id of ['inertial-tank','ripple-light','bored-hub','breakwater']){
   const source=fs.readFileSync(path.resolve(__dirname,'../sdk/examples/scenes',id+'.dd'),'utf8')
   const svg=sdk.generateDiagram(source,{format:'interactive-svg',theme:'dark'}).svg
   await p.goto('about:blank')
   await p.setContent('<style>body{margin:0}svg{width:720px;height:440px}</style>'+svg)
   const result=await p.evaluate(async id=>{
    const root=document.querySelector('svg')
    const hit=root.querySelector('[data-control] rect')||root
    // Dispatch a repeatable sweep without inter-process round trips.
    // The real drag check is separate in physical-gallery.cjs.
    root.setPointerCapture=()=>{}
    const emit=(type,x)=>hit.dispatchEvent(new PointerEvent(type,{bubbles:true,isPrimary:true,pointerId:1,button:0,buttons:1,clientX:x,clientY:220}))
    const delays=[]
    let prev=0
    const state=()=>Array.from(root.querySelectorAll('path')).map(el=>el.getAttribute('d')).join('')
    const start=state()
    emit('pointerdown',360)
    for(let i=0;i<101;i++){
     const now=await new Promise(requestAnimationFrame)
     if(i>10)delays.push(now-prev)
     if(id!=='ripple-light')emit('pointermove',360+95*Math.sin(i/15))
     prev=now
    }
    emit('pointerup',360)
    delays.sort((a,b)=>a-b)
    return {changed:start!==state(),median:delays[44],p95:delays[85]}
   },id)
   assert(result.changed,id)
   console.log(id,svg.length,gzipSync(svg).length,result.median.toFixed(1),result.p95.toFixed(1))
  }
 }finally{await b.close()}
})()
