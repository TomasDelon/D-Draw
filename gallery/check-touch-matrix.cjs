'use strict'
// Load each compiled SVG as its own XML document, without the gallery host.
const {chromium}=require('../sdk/node_modules/playwright')
const {generateDiagram}=require('../sdk')
const {read}=require('./language.cjs')
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const entries=require('./sources.json').filter(e=>(e.format||'interactive-svg')==='interactive-svg'&&
 (!process.env.TOUCH_ONLY||new RegExp(process.env.TOUCH_ONLY).test(e.id)))
const widths=[375,768,1120],themes=['light','dark']
function state(){
 const root=document.documentElement
 const surface=root.querySelector('svg#canvas,svg#md-viewport')||root
 const m=surface.getScreenCTM(),b=root.getBoundingClientRect()
 const handles=[...root.querySelectorAll('[data-handle]')].map(el=>{
  const r=el.getBoundingClientRect()
  return {x:r.x+r.width/2,y:r.y+r.height/2,pose:[el.getAttribute('cx'),el.getAttribute('cy')].join(',')}
 })
 return {classic:!!root.querySelector('svg#canvas,svg#md-viewport'),scale:Math.hypot(m.a,m.b),cx:b.x+b.width/2,cy:b.y+b.height/2,handles}
}
async function exercise({page,session,width},counts,id){
 const touch=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints})
 const pose=async()=>{
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  return page.evaluate(state)
 }
 const initial=await pose()
 if(initial.handles.length)counts.controls[id]=initial.handles.length
 const relative=s=>s.scale/initial.scale
 assert(initial.scale>0&&initial.cx>0&&initial.cx<width&&initial.cy>0&&initial.cy<820,'initial viewport')
 await page.locator('svg').first().focus()
 await page.keyboard.press('=')
 const keyed=relative(await pose())
 assert(keyed>1.01,'keyboard zoom '+keyed)
 await page.keyboard.press(initial.classic?'Escape':'Home')
 assert(Math.abs(relative(await pose())-1)<.001,'keyboard reset')
 counts.keyboard++
 const positions=s=>s.handles.map(h=>h.pose)
 for(let index=0;index<Math.max(1,initial.handles.length);index++){
  // Pinch near the handle so a point near the frame stays reachable.
  const anchor=initial.handles[index]||{x:initial.cx,y:initial.cy}
  const radius=Math.min(initial.cx,initial.cy)*.22
  const cx=Math.max(radius*1.5,Math.min(width-radius*1.5,anchor.x))
  const pair=r=>[-1,1].map((sign,id)=>({id,x:cx+sign*r,y:anchor.y}))
  await touch('touchStart',...pair(radius))
  await touch('touchMove',...pair(radius*1.35))
  await touch('touchEnd')
  const zoomed=await pose(),zoom=relative(zoomed)
  assert(zoom>1.05&&zoom<1.6,'pinch '+zoom)
  assert.deepEqual(positions(zoomed),positions(initial),'pinch edited the drawing')
  counts.pinch++
  if(!initial.handles.length)return
  const h=zoomed.handles[index]
  assert(h.x>=0&&h.x<width&&h.y>=0&&h.y<820,'handle outside the viewport')
  let moved=false
  for(const [dx,dy] of [[-60,48],[140,-110],[-180,-140],[0,220],[width-4-h.x,0],[4-h.x,0],[0,4-h.y],[0,816-h.y],[4-h.x,4-h.y],[width-4-h.x,4-h.y],[4-h.x,816-h.y],[width-4-h.x,816-h.y]]){
   await touch('touchStart',{x:h.x,y:h.y})
   await touch('touchMove',{x:h.x+dx,y:h.y+dy})
   await touch('touchEnd')
   const after=await pose()
   assert(Math.abs(relative(after)-zoom)<.001,'drag changed zoom')
   if(after.handles[index].pose!==h.pose){
    counts.drag++
    await page.keyboard.press(initial.classic?'Escape':'Home')
    const reset=await pose()
    assert(Math.abs(relative(reset)-1)<.001,'reset after drag')
    assert.deepEqual(positions(reset),positions(initial),'pose after reset')
    counts.reset++
    moved=true
    break
   }
  }
  assert(moved,'stationary touch handle '+index)
  const keys=[['ArrowRight','ArrowLeft'],['ArrowUp','ArrowDown'],['Shift+ArrowUp','Shift+ArrowDown']][index]
  let stepped=false
  for(const key of keys){
   await page.keyboard.press(key)
   const step=await pose()
   if(step.handles[index].pose!==initial.handles[index].pose){stepped=true;break}
  }
  assert(stepped,'keyboard did not move handle '+index)
  counts.step++
  await page.keyboard.press('Home')
  assert.deepEqual(positions(await pose()),positions(initial),'keyboard step reset')
 }
}
async function main(){
 assert(entries.length)
 const browser=await chromium.launch()
 const dir=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'ddraw-touch-'))
 const errors=[]
 try{
  const devices=await Promise.all(widths.map(async width=>{
   const page=await browser.newPage({offline:true,viewport:{width,height:820},hasTouch:true})
   page.setDefaultTimeout(3500)
   const device={width,page,session:await page.context().newCDPSession(page)}
   page.on('pageerror',e=>errors.push([device.id,width,e.message.slice(0,120)]))
   return device
  }))
  let expected
  for(const theme of themes){
   const counts=devices.map(()=>({keyboard:0,pinch:0,drag:0,reset:0,step:0,controls:{}}))
   for(const {id,folder} of entries){
    const {svg}=generateDiagram(read(id,folder),{theme,format:'interactive-svg'})
    const file=dir+'/'+id+'.svg'
    fs.writeFileSync(file,svg)
    await Promise.all(devices.map(async(device,i)=>{
     device.id=theme+' '+id
     try{
      await device.page.goto(pathToFileURL(file).href)
      await exercise(device,counts[i],id)
     }catch(e){
      const error=[theme,id,device.width,e.message.slice(0,120)]
      errors.push(error)
      console.error(JSON.stringify(error))
     }
    }))
    fs.unlinkSync(file)
   }
   for(const [i,{controls,...totals}] of counts.entries()){
    expected??=controls
    assert.deepEqual(controls,expected,'handle inventory differs by width or theme')
    const n=Object.values(controls).reduce((a,b)=>a+b,0)
    const result={theme,width:widths[i],cards:entries.length,withHandles:Object.keys(controls).length,...totals}
    if(process.argv.includes('--report'))result.controls=controls
    console.log(JSON.stringify(result))
    if(!errors.length)assert.deepEqual(totals,{keyboard:entries.length,pinch:entries.length+n-result.withHandles,drag:n,reset:n,step:n})
   }
  }
  assert.equal(errors.length,0,JSON.stringify(errors.slice(0,4)))
 }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
}
main().catch(e=>{console.error(e);process.exitCode=1})
