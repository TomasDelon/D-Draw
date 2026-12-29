const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
;(async()=>{const b=await chromium.launch();try{
 for(const width of [375,1040]){
 const page=await b.newPage({offline:true,viewport:{width,height:800}})
 await page.goto(require('node:url').pathToFileURL(__dirname+'/../output/gallery/D-Draw.html').href+'#segment-projection')
 const frame=page.locator('#segment-projection iframe')
 await frame.scrollIntoViewIfNeeded()
 const svg=frame.contentFrame().locator('svg:root')
 await svg.waitFor()
 await frame.contentFrame().locator('.halo').waitFor({state:'attached'})
 const box=await frame.evaluate(f=>{
  const style=getComputedStyle(f),rect=f.getBoundingClientRect()
  return {x:rect.left+f.clientLeft+parseFloat(style.paddingLeft),y:rect.top+f.clientTop+parseFloat(style.paddingTop)}
 })
 const map=async(x,y)=>{const [u,v]=await svg.evaluate((s,[x,y])=>{const p=new DOMPoint(x,y).matrixTransform(s.getScreenCTM());return [p.x,p.y]},[x,y]);return [box.x+u,box.y+v]}
 await page.mouse.move(...await map(419.2,107.6));await page.mouse.down()
 for(const x of [320,185,445]){
 await page.mouse.move(...await map(x,115),{steps:6})
 const line=frame.contentFrame().locator('line[stroke-dasharray]').last()
 await svg.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
 const value=Number(await line.getAttribute('x2'))
 assert.ok(Math.abs(value-Math.max(258,Math.min(x,382)))<3)
 }
 await page.mouse.up()
 console.log(width,'projection follows point and clamps at each end')
 await page.close()
 }
}finally{await b.close()}})()
