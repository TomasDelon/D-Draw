const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const width of [375,1120]){
   const page=await b.newPage({offline:true,viewport:{width,height:820}})
   page.setDefaultTimeout(7500)
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(pathToFileURL(__dirname+'/../output/gallery/D-Draw.html').href)
   await page.locator('summary').first().click()
   const setting=page.locator('#min-zoom')
   assert.equal(await setting.inputValue(),'1')
   const card=await page.locator('article').evaluateAll(nodes=>nodes.findIndex(n=>n.row.format==='interactive-svg'))
   assert.ok(card>=0)
   const tile=page.locator('article').nth(card)
   for(const value of ['1','0.75','0.5','1']){
    if(await setting.inputValue()!==value)await setting.selectOption(value)
    await tile.scrollIntoViewIfNeeded()
    const svg=tile.frameLocator('iframe').locator('svg:root')
    await svg.waitFor()
    assert.equal(await svg.getAttribute('data-dd-min-zoom'),value)
    const result=await svg.evaluate(async root=>{
     const target=root.querySelector('svg#canvas,svg#md-viewport')||root
     const scale=()=>Math.hypot(target.getScreenCTM().a,target.getScreenCTM().b)
     const start=scale()
     const wheel=async deltaY=>{
      for(let i=0;i<8;i++)root.dispatchEvent(new WheelEvent('wheel',{clientX:120,clientY:100,deltaY,bubbles:true,cancelable:true}))
      await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
      return scale()/start
     }
     return [await wheel(4000),await wheel(-4000),await wheel(4000)]
    })
    for(const [i,n] of [+value,4,+value].entries())assert.ok(Math.abs(result[i]-n)<.001,JSON.stringify({width,value,result}))
   }
   assert.deepEqual(errors,[])
   console.log(width,'gallery zoom settings passed')
   await page.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
