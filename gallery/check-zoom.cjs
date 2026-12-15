'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(__dirname+'/../output/gallery/D-Draw.html').href
const entries=require('./sources.json')
// Exercise the emitted listeners with large deltas. Real wheel and pointer
// input below cover iframe routing separately from saturation.
async function limits(root,initial){
 const canvas=root.querySelector('svg#canvas')||root.querySelector('svg#md-viewport')||root
 const scale=()=>{
  const m=canvas.getScreenCTM()
  return Math.hypot(m.a,m.b)/initial
 }
 const box=root.getBoundingClientRect()
 const clientX=box.left+box.width/2,clientY=box.top+box.height/2
 const paint=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 const wheel=async deltaY=>{
  for(let i=0;i<8;i++)root.dispatchEvent(new WheelEvent('wheel',{clientX,clientY,deltaY,bubbles:true,cancelable:true}))
  await paint()
  return scale()
 }
 const max=await wheel(-4000),min=await wheel(4000)
 for(const x of [.05,.95,.15,.85,.25,.75]){
  for(const y of [.08,.92,.35,.65,.5]){
   const point={clientX:box.left+x*box.width,clientY:box.top+y*box.height}
   const node=document.elementFromPoint(point.clientX,point.clientY)
   if(!node||!root.contains(node)||!['rect','svg'].includes(node.localName))continue
   node.dispatchEvent(new MouseEvent('dblclick',{...point,bubbles:true,cancelable:true}))
   await paint()
   if(Math.abs(scale()-1)<.001)return [max,min,scale()]
  }
 }
 return [max,min,scale()]
}
async function drag(page,handle){
 const pose=()=>handle.evaluate(n=>[n.getAttribute('cx'),n.getAttribute('cy')])
 const before=await pose(),b=await handle.boundingBox()
 const x=b.x+b.width/2,y=b.y+b.height/2
 for(const [dx,dy] of [[-45,38],[130,-96],[-200,-135],[0,220],[390,0],[-390,0]]){
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x+dx,y+dy,{steps:4})
  await page.mouse.up()
  await page.waitForTimeout(45)
  if(String(await pose())!==String(before))return
 }
 throw Error('Stationary handle after zoom')
}
async function run(){
 const browser=await chromium.launch()
 try{
  const errors=[]
  for(const width of [375,1120]){
   const page=await browser.newPage({offline:true,viewport:{width,height:820}})
   page.setDefaultTimeout(2500)
   page.on('pageerror',e=>errors.push([width,e.message]))
   await page.goto(url)
   const cards=page.locator('article')
   const rows=await cards.evaluateAll(els=>els.map(e=>[e.row.id,e.row.format]))
   assert.deepEqual(rows.map(([id])=>id).sort(),entries.map(r=>r.id).sort())
   const passed=[],drags=[]
   for(const [i,[id,format]] of rows.entries()){
    if(format!=='interactive-svg'||process.env.ZOOM_ONLY&&!new RegExp(process.env.ZOOM_ONLY).test(id))continue
    try{
     const card=cards.nth(i)
     await card.evaluate(c=>c.scrollIntoView({block:'center'}))
     const svg=card.frameLocator('iframe').locator('svg').first()
     const view=()=>svg.evaluate(el=>{
      const target=el.querySelector('svg#canvas')||el.querySelector('svg#md-viewport')||el
      const m=target.getScreenCTM()
      return Math.hypot(m.a,m.b)
     })
     const initial=await view(),b=await svg.boundingBox()
     const handle=card.frameLocator('iframe').locator('[data-handle]').first()
     const movable=await handle.count()>0
     if(entries.find(e=>e.id===id).folder==='atlas')assert(movable,'Missing handle')
     const anchor=movable?await handle.boundingBox():b
     await page.mouse.move(anchor.x+anchor.width*.5,anchor.y+anchor.height*.5)
     await page.mouse.wheel(0,-240)
     for(let j=0;j<5&&await view()===initial;j++)await page.waitForTimeout(25)
     const zoom=await view()
     assert(initial>0&&zoom>initial*1.01,initial+' -> '+zoom)
     if(movable){
      await drag(page,handle)
      assert(Math.abs(await view()-zoom)<.001,'Zoom changed during drag')
      drags.push(id)
     }
     const scales=await svg.evaluate(limits,initial)
     assert(scales.every((v,i)=>Math.abs(v-[4,.5,1][i])<.001),'max, min, reset = '+scales)
     passed.push(id)
    }catch(e){errors.push([width,id,e.message.slice(0,110)]);console.error(errors.at(-1))}
   }
   if(!process.env.ZOOM_ONLY)assert.equal(passed.length,rows.filter(r=>r[1]==='interactive-svg').length)
   assert(passed.length>0)
   console.log(width,passed.length,'zoom ranges and resets',drags.length,'drags after zoom')
   if(process.argv.includes('--report'))console.log(JSON.stringify({width,passed,drags}))
   await page.close()
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
