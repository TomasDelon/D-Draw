'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const sdk=require('../sdk')
const {read}=require('./language.cjs')
const assert=require('node:assert/strict')
const source=read('M12-C','atlas')
async function run(){
 const browser=await chromium.launch()
 try{
  const errors=[]
  const page=await browser.newPage({offline:true,viewport:{width:840,height:500}})
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(__dirname+'/../sdk/output/studio/index.html').href)
  for(const format of ['static-svg','interactive-svg','animated-svg']){
   const settings={format,theme:'dark'}
   const old=sdk.createRevision(source,settings,{generateDiagram:require('../sdk/generation.cjs').previousPanelOffsets})
   const saved=await page.evaluate(text=>window.dd.recover(text),sdk.shareRevision(old.manifest,old.artifact))
   assert.equal(saved.revisionId,old.manifest.revisionId)
   const compiled=await page.evaluate(({source,format})=>window.dd.compile(source,format,'dark'),{source,format})
   assert.equal(compiled.svg,sdk.createRevision(source,compiled.options).artifact)
  }
  await page.setContent(sdk.generateDiagram(source,{theme:'dark',format:'interactive-svg'}).svg)
  const root=page.locator('svg').first(),box=await root.locator('circle[data-handle]').first().boundingBox()
  const x=box.x+box.width*.5,y=box.y+box.height*.5
  const pose=()=>root.evaluate(el=>{
   const read=(id,k)=>+el.querySelector('[data-object="'+id+'"]').getAttribute(k)
   for(const [id,tag] of [['Q','View1Item4'],['P','Inline1']]){
    if(Math.abs(read(tag,'x')-read(id,'cx')-17)>.01||Math.abs(read(tag,'y')-read(id,'cy')+16)>.01)
     throw Error('Detached label '+id)
   }
   return ['P','Q'].map(id=>[read(id,'cx'),read(id,'cy')])
  })
  const settle=()=>root.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true)))))
  const start=await pose()
  async function drag(count){
   await page.mouse.move(x,y)
   await root.evaluate(el=>el.addEventListener('pointerdown',e=>el._pointer=e.pointerId,{once:true}))
   await page.mouse.down()
   await root.evaluate((el,{x,y,count})=>{
    for(let i=1;i<=count;i++)el.dispatchEvent(new PointerEvent('pointermove',{pointerId:el._pointer,clientX:x+75*i/count,clientY:y,buttons:1}))
    el.dispatchEvent(new PointerEvent('pointerup',{pointerId:el._pointer,clientX:x+75,clientY:y}))
   },{x,y,count})
   await page.mouse.up()
   await settle()
   const end=await pose()
   assert.notDeepEqual(end,start)
   await page.keyboard.press('Home')
   await settle()
   assert.deepEqual(await pose(),start)
   return end
  }
  assert.deepEqual(await drag(100),await drag(1))
  assert.deepEqual(errors,[])
  console.log('Offline Studio recovered three prior artifacts. Both panels held their anchors through burst, release and reset.')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
