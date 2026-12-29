'use strict'
// Exercise the same simultaneously visible groups as the gallery. No timing
// gate on shared runners. Verify actual motion and compare identical clocks.
const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require('../sdk'),rows=require('../gallery/full.cjs').inventory()
const groups=[['world-mixing','world-eddy-scales'],['scene-flow','scene-jet','scene-standing','scene-disk','scene-membrane','scene-lorenz']]
const sources=new Map()
for(const id of [...groups.flat(),'world-membrane-modes']){
 const {source}=rows.find(r=>r.id===id)
 const compile=s=>sdk.generateDiagram(s,{theme:'dark',format:'interactive-svg'}).svg
 const old=compile(source.replace('accelerate(worker)','accelerate()')),current=compile(source)
 assert.equal(old.split('<script')[0],current.split('<script')[0],id+' vector poster')
 sources.set(id,[old,current].map(s=>'data:image/svg+xml;base64,'+Buffer.from(s).toString('base64')))
}
;(async()=>{
 const b=await chromium.launch()
 try{
  const errors=[]
  for(const ids of groups)for(const mode of [0,1]){
   const p=await b.newPage({viewport:{width:1460,height:990},offline:true})
   p.on('pageerror',e=>errors.push(e.message))
   await p.addInitScript(()=>{
    const raf=requestAnimationFrame.bind(window)
    window.events=[]
    window.commits=0
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
    proto.drawImage=function(...args){
     const result=draw.apply(this,args)
     if(args[0] instanceof ImageBitmap)window.commits++
     return result
    }
    window.requestAnimationFrame=f=>raf(t=>{
     const start=performance.now()
     f(t)
     events.push([start,performance.now()-start,commits])
    })
   })
   await p.setContent(ids.map(id=>'<iframe sandbox="allow-scripts" style="width:460px;height:460px" src="'+sources.get(id)[mode]+'"></iframe>').join(''))
   await p.waitForTimeout(1000)
   const frames=p.frames().slice(1)
   await Promise.all(frames.map(f=>f.evaluate(()=>events.length=0)))
   await p.waitForTimeout(4000)
   for(const [i,f] of frames.entries()){
    if(ids[i]==='scene-disk')continue
    const result=await f.evaluate(()=>({
     frames:events.length,fps:Math.round((events.length-1)*1000/(events.at(-1)?.[0]-events[0]?.[0])),
     // Count new images available on distinct refreshes, not only callbacks.
     presented:Math.round(1000*events.slice(1).filter((e,j)=>e[2]!==events[j][2]).length/(events.at(-1)?.[0]-events[0]?.[0])),
     cost:+(events.reduce((a,e)=>a+e[1],0)/events.length).toFixed(2)
    }))
    if(mode&&ids[i]==='scene-membrane')assert(result.presented>0,'Worker never painted')
    if(!result.presented)delete result.presented
    console.log(mode?'accelerated':'previous',ids[i],result)
    assert(result.frames>2,ids[i])
   }
   await p.close()
  }
  for(const id of ['scene-membrane','world-membrane-modes']){
   const p=await b.newPage({viewport:{width:680,height:530}})
   p.on('pageerror',e=>errors.push(e.message))
   await p.goto(sources.get(id)[1])
   await p.waitForSelector('canvas',{timeout:5000})
   await p.keyboard.press('Space')
   const read=()=>p.evaluate(()=>document.querySelector('canvas').toDataURL())
   await p.waitForTimeout(80)
   const first=await read()
   await p.mouse.move(300,200);await p.mouse.down();await p.mouse.move(375,250);await p.mouse.up()
   await p.waitForTimeout(100)
   assert((await read())!==first,'orbit')
   const w=await p.locator('canvas').evaluate(c=>c.width)
   await p.mouse.wheel(0,-320)
   await p.waitForFunction(w=>document.querySelector('canvas').width>w,w,{timeout:3000})
   await p.addInitScript(()=>HTMLCanvasElement.prototype.getContext=()=>null)
   await p.reload()
   const paths=p.locator('[data-layer] path')
   await paths.first().waitFor({state:'attached'})
   const before=await paths.first().getAttribute('d')
   await p.waitForTimeout(180)
   assert.notEqual(await paths.first().getAttribute('d'),before,'native SVG fallback')
   await p.close()
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
})()
