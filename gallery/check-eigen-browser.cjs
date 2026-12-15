'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
async function run(){
 const browser=await chromium.launch()
 try{
  for(const width of [375,990]){
   const page=await browser.newPage({offline:true,viewport:{width,height:820}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(pathToFileURL(__dirname+'/../output/gallery/Relations.html').href)
   const frame=page.locator('article').first().frameLocator('iframe')
   const svg=frame.locator('svg').first()
   const state=()=>svg.evaluate(async root=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const origin=+root.querySelector('[data-object="O"]').getAttribute('cy')
    const arrow=root.querySelector('path[data-object="Vertical"]')
    const coords=arrow?.getAttribute('d').match(/-?[\d.]+/g).map(Number)
    const grid=root.querySelector('path[data-object="W"]').getAttribute('d')
    const height=Math.max(...grid.match(/-?[\d.]+/g).map(Number).filter((_,i)=>i%2).map(y=>Math.abs(y-origin)))
    return {sign:coords?Math.sign(origin-coords[3]):0,height}
   })
   const start=await state()
   assert.equal(start.sign,1)
   const handle=frame.locator('[data-handle]').first()
   const b=await handle.boundingBox()
   await page.mouse.move(b.x+b.width/2,b.y+b.height/2)
   await page.mouse.down()
   await page.mouse.move(b.x+b.width/2+width*.3,b.y+b.height/2,{steps:8})
   await page.mouse.up()
   assert.equal((await state()).sign,-1)
   let pose
   for(let i=0;i<256;i++){
    await page.keyboard.press('ArrowLeft')
    pose=await state()
    if(pose.sign!==-1)break
   }
   assert.deepEqual(pose,{sign:0,height:0})
   await page.keyboard.press('ArrowLeft')
   assert.equal((await state()).sign,1)
   await page.keyboard.press('Home')
   assert.deepEqual(await state(),start)
   assert.deepEqual(errors,[])
   console.log(width,'px eigenvector reversal, zero image and reset passed')
   await page.close()
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
