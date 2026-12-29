'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const sdk=require('../sdk')
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const width of [365,720,1024]){
   const page=await b.newPage({offline:true,viewport:{width,height:width},reducedMotion:'reduce'})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   let count=0
   for(const [id] of require('../gallery/recovered-03.json')){
    const src=fs.readFileSync(path.join(__dirname,'../sdk/examples/verification/recovered',id+'.dd'),'utf8').trim()
    const {svg}=sdk.generateDiagram(src,{format:'interactive-svg',theme:'dark'})
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
    const controls=page.locator('[data-control]')
    if(!await controls.count()){
     assert.ok(['phase-circle','modal-exchange'].includes(id))
     continue
    }
    const position=()=>page.evaluate(async()=>{
     await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
     return Array.from(document.querySelectorAll('[data-control]'),el=>{
      const r=el.getBoundingClientRect()
      return [r.x,r.y,r.width,r.height].map(v=>Math.round(v*10))
     })
    })
    if(['saddle-rulings','diagonal-slice'].includes(id)){
     const start=await position()
     const value=()=>controls.first().getAttribute('aria-valuenow')
     const before=await value()
     await page.mouse.move(width*.13,width*.45)
     await page.mouse.down()
     await page.mouse.move(width*.48,width*.56,{steps:10})
     assert.notDeepEqual(await position(),start,id+' camera did not move')
     await page.mouse.up()
     assert.equal(await value(),before,id+' orbit changed the construction')
     await page.keyboard.press('Home')
     assert.deepEqual(await position(),start,id+' camera failed reset')
    }
    for(const control of await controls.all()){
     const start=await position()
     const [x,y,vertical]=await control.evaluate(el=>{
      const c=el.querySelector('circle')||el.querySelector('path')
      const p=c.localName==='circle'?new DOMPoint(c.cx.baseVal.value,c.cy.baseVal.value):c.getPointAtLength(8)
      const hit=p.matrixTransform(c.getScreenCTM())
      return [hit.x,hit.y,el.dataset.axis==='y']
     })
     await page.mouse.move(x,y)
     await page.mouse.down()
     await page.mouse.move(x+(vertical?0:width*.08),y+(vertical?width*.06:0),{steps:4})
     await page.mouse.up()
     assert.notDeepEqual(await position(),start,id+' did not move at '+width)
     await page.keyboard.press('Home')
     assert.deepEqual(await position(),start,id+' failed reset at '+width)
     count++
    }
   }
   assert.deepEqual(errors,[])
   console.log(width,count,'drag and reset checks')
   await page.close()
  }
 }finally{await b.close()}
})()
