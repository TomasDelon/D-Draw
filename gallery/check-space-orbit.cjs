'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(__dirname+'/../output/gallery/D-Draw.html').href
async function run(){
 const browser=await chromium.launch()
 try{
  for(const width of [375,1120]){
   const page=await browser.newPage({offline:true,viewport:{width,height:820}})
   page.setDefaultTimeout(5000)
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(url)
   const cards=page.locator('article')
   const ids=await cards.evaluateAll(els=>els.map(e=>e.row.source.startsWith('space()')?e.row.id:null))
   assert(ids.filter(Boolean).length>=3)
   for(const [index,id] of ids.entries()){
    if(!id)continue
    const tile=cards.nth(index)
    await tile.evaluate(el=>el.scrollIntoView({block:'center'}))
    const svg=tile.frameLocator('iframe').locator('svg').first()
    const pose=()=>svg.evaluate(async root=>{
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
     return [...root.querySelectorAll('circle,polygon,polyline')].map(e=>['cx','cy','points'].map(k=>e.getAttribute(k)))
    })
    const before=await pose(),b=await svg.boundingBox()
    const x=b.x+b.width*.33,y=b.y+b.height*.36
    await page.mouse.move(x,y)
    await page.mouse.down()
    await page.mouse.move(x+b.width*.24,y+b.height*.08,{steps:6})
    await page.mouse.up()
    const after=await pose()
    assert(after.length&&before.length,id)
    assert.notDeepEqual(after,before,id+' did not orbit')
    assert.deepEqual(await pose(),after,id+' changed after release')
    console.log(width,id,'orbit passed')
   }
   assert.deepEqual(errors,[])
   await page.close()
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
