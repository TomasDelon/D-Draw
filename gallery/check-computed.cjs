'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const {read}=require('./language.cjs')
const sdk=require('../sdk')
const file=require('node:url').pathToFileURL(__dirname+'/../sdk/output/studio/index.html').href
const ids=process.argv.length>2?process.argv.slice(2):['C01-A','C01-B','C02-A','C02-B','C02-C','C05-A','C06-B','M02-B','F06-A','I10-A','I08-C','M07-C','M08-A','M16-B','M19-B','I06-C','C03-B','C03-C','C04-A','C04-B','C04-C','C05-C','C07-A','C07-C','C08-C','C13-B']
async function run(){
 const browser=await chromium.launch()
 try{
  const studio=await browser.newPage({offline:true})
  const errors=[]
  studio.on('pageerror',e=>errors.push(e.message))
  await studio.goto(file)
  const touch=await browser.newPage({offline:true,viewport:{width:768,height:600},hasTouch:true})
  touch.on('pageerror',e=>errors.push(e.message))
  const session=await touch.context().newCDPSession(touch)
  for(const id of ids){
   const source=read(id,'atlas')
   for(const theme of ['dark','light'])for(const format of ['static-svg','interactive-svg','animated-svg']){
    const result=await studio.evaluate(({source,format,theme})=>window.dd.compile(source,format,theme),{source,format,theme})
    const expected=sdk.createRevision(source,result.options)
    if(result.svg!==expected.artifact)throw Error(id+' '+theme+' '+format+' differs in Studio')
    assert.equal(sdk.recoverRevision(result.portable).manifest.source.input,source)
    if(format!=='interactive-svg')continue
    await touch.setContent(result.svg)
    const handles=touch.locator('[data-handle]')
    assert(await handles.count()>0,id)
    const coordinates=h=>h.evaluate(n=>[n.getAttribute('cx'),n.getAttribute('cy')])
    for(let i=0;i<await handles.count();i++){
     const h=handles.nth(i),before=await coordinates(h),box=await h.boundingBox()
     const x=box.x+box.width/2,y=box.y+box.height/2
     for(const [u,v] of [[120,-100],[-140,95],[0,-190],[160,0]]){
      for(const [type,dx,dy] of [['touchStart',0,0],['touchMove',u,v],['touchEnd',u,v]]){
       await session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+dx,y:y+dy}]})
      }
      await touch.waitForTimeout(70)
      if(String(await coordinates(h))!==String(before))break
     }
     assert.notDeepEqual(await coordinates(h),before,id+' inactive touch '+i)
     await touch.keyboard.press('Home')
     await touch.waitForTimeout(70)
     assert.deepEqual(await coordinates(h),before,id+' reset '+i)
    }
   }
   console.log(id+' studio and tablet passed')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
