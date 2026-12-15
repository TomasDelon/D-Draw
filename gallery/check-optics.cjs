'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(__dirname+'/../output/gallery/Optics.html').href
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const width of [990,375]){
   const page=await b.newPage({offline:true,viewport:{width,height:800}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(url)
   for(let i=0;i<4;i++){
    const tile=page.locator('article').nth(i)
    await tile.evaluate(el=>el.scrollIntoView({block:'center'}))
    const f=tile.frameLocator('iframe')
    const lab=i===1||i===2
    const handle=f.locator(lab?'[data-lab] circle':'[data-handle]').last()
    await handle.waitFor({timeout:4000})
    const symbols=async()=>f.locator('text').allTextContents()
    const before=await handle.boundingBox()
    const x=before.x+before.width/2,y=before.y+before.height/2
    if(lab)assert((await symbols()).includes('t'))
    await page.mouse.move(x,y)
    await page.mouse.down()
    await page.mouse.move(x+[40,50,45,0][i],y+[0,0,0,55][i],{steps:10})
    await page.mouse.up()
    await page.waitForTimeout(100)
    const after=await handle.boundingBox()
    assert(Math.hypot(after.x-before.x,after.y-before.y)>8,i+' drag')
    if(lab){
     assert.equal((await symbols()).includes('t'),i===2)
     assert(await f.locator('[data-mml-node]').count()>0)
    }else assert(await f.locator('use[href^="#dd-mark-"]').count()>=5)
   }
   assert.deepEqual(errors,[])
   console.log(width,'optics gestures passed')
   await page.close()
  }
 }finally{await b.close()}
})()
