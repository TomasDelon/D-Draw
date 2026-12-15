const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const examples={...require('../sdk/test-port-balance.cjs'),...require('../sdk/test-cut-fields.cjs')}
const path=require('node:path')
async function run(){
 const browser=await chromium.launch()
 try{
  const sheet=require('./study-sheet.cjs')
  await sheet(browser,'Engineering',examples,{flow:'Flow and instrumentation',pipeline:'Data and execution order',slice:'Field, contours and profile',layers:'Oblique transect',exploded:'Axial separation',map:'Scale and meridian crossing'},id=>['slice','exploded'].includes(id)?'animated-svg':id==='flow'||id==='layers'?'interactive-svg':'static-svg')
  const page=await browser.newPage({offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const url=file=>require('node:url').pathToFileURL(path.resolve('output/dd',file)).href
  await page.goto(url('Engineering.html'))
  await page.setViewportSize({width:1280,height:1200})
  for(const frame of page.frames().slice(1))await frame.locator('path[data-object]:visible').first().waitFor({state:'visible',timeout:5000})
  await page.screenshot({path:'output/dd/engineering.png',fullPage:true})
  for(const width of [365,940]){
   await page.setViewportSize({width,height:460})
   await page.goto(url('engineering/flow.svg'))
   const box=await page.locator('[data-handle="0"]').boundingBox()
   const read=()=>page.evaluate(()=>{
    const p=id=>document.querySelector('path[data-object="'+id+'"]')
    const end=id=>{const el=p(id),q=el.getPointAtLength(el.getTotalLength());return [q.x,q.y]}
    return [end('I'),end('W'),p('Y').getBBox().x,p('K').getAttribute('stroke-dasharray')]
   })
   const old=await read()
   await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
   await page.mouse.down();await page.mouse.move(box.x+width*.2,box.y,{steps:10});await page.mouse.up()
   await page.evaluate(()=>new Promise(requestAnimationFrame))
   const now=await read()
   assert.ok(now[2]>old[2]+10)
   for(const [a,b,x,dash] of [old,now]){
    assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<.01)
    assert.ok(Math.abs(a[0]-x)<.01)
    assert.ok(dash)
   }
  }
  await page.goto(url('engineering/slice.svg'))
  const bounds=await page.evaluate(()=>{
   const root=document.documentElement
   root.pauseAnimations()
   return Array.from({length:25},(_,i)=>{
    root.setCurrentTime(i/4)
    return ['P','K','C','L'].map(id=>{
     const node=[...root.querySelectorAll('path[data-object="'+id+'"]')].find(n=>n.getClientRects().length)
     const {x,y,width,height}=node.getBBox()
     return {x,y,width,height}
    })
   })
  })
  assert.ok(bounds[6][2].width>bounds[0][2].width*1.2)
  assert.ok(bounds[6][3].y>bounds[0][3].y)
  assert.ok(bounds[0][0].y>bounds[12][0].y)
  for(let i=0;i<12;i++)assert.deepEqual(bounds[i],bounds[24-i])
  assert.deepEqual(errors,[])
  console.log('Live control volume and leader alignment, three synchronized slice panels and reverse playback passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
