'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const {inspectDrawing}=require('../sdk')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(__dirname+'/../output/gallery/D-Draw.html').href
async function check(){
 const browser=await chromium.launch()
 try{
  for(const width of [375,1120]){
   const page=await browser.newPage({offline:true,viewport:{width,height:820}})
   page.setDefaultTimeout(4500)
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(url)
   const cards=page.locator('article')
   const cases=await cards.evaluateAll(els=>els.map(({row:{id,source}},index)=>({id,source,index})))
   let steps=0,keys=0,variables=0
   for(const {id,index,source} of cases){
    if(!/^(graph|molecule|pendulum|optics|tangentPlane|frenet|region)\(/.test(source))continue
    const {motion,family}=inspectDrawing(source,{details:true})
    if(family==='schematic'&&!motion.selection)continue
    const card=cards.nth(index)
    await card.evaluate(c=>c.scrollIntoView({block:'center'}))
    const svg=card.frameLocator('iframe').locator('svg').first()
    await svg.waitFor()
    if(family==='graph'){
     await svg.focus()
     const count=motion.constraints.step.states.length
     for(let i=0;i<=count;i++){
      const active=await svg.locator('[data-step]').evaluateAll(els=>els.filter(e=>getComputedStyle(e).display!=='none').map(e=>+e.dataset.step))
      assert.deepEqual(active,[i%count],id)
      steps++
      await page.keyboard.press('ArrowRight')
     }
    }else if(motion.selection){
     const marks=await svg.locator('[data-key]').evaluateAll(els=>els.map(e=>e.dataset.key))
     assert.deepEqual(new Set(marks),new Set(motion.selection.keys),id)
     await svg.focus()
     for(const key of new Set(marks)){
      await page.keyboard.press(']')
      const active=await svg.locator('[data-selected="true"]').evaluateAll(els=>els.map(e=>e.dataset.key))
      assert.deepEqual(active,motion.selection.panels.map(()=>key),id)
      keys++
     }
    }else{
     const current=await svg.evaluate(el=>el.mathDiagram.snapshot())
     for(const v of motion.variables){
      const o=current.observations
      const value=v.name==='angle'&&o.direction?Math.atan2(o.direction[1],o.direction[0]):o[v.name]
      assert(Math.abs(v.initial-value)<1e-8,id+' '+v.name)
      variables++
     }
     if(motion.handles)assert.deepEqual(current.handles.map(h=>h.action),motion.handles.map(h=>h.action))
    }
   }
   assert.deepEqual(errors,[])
   assert(steps&&keys&&variables)
   console.log(width,steps,'walk positions,',keys,'linked keys,',variables,'initial quantities')
   await page.close()
  }
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
