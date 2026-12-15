'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const sdk=require('../sdk')
const {read}=require('../gallery/language.cjs')
const assert=require('node:assert/strict')
const prior=require('../sdk/generation.cjs').previousFacetVisibility
async function run(){
 const browser=await chromium.launch()
 try{
  const studio=await browser.newPage({offline:true})
  const errors=[]
  studio.on('pageerror',e=>errors.push(e.message))
  await studio.goto(pathToFileURL(__dirname+'/../sdk/output/studio/index.html').href)
  const page=await browser.newPage({offline:true,viewport:{width:720,height:540}})
  page.on('pageerror',e=>errors.push(e.message))
  async function poses(svg){
   await page.setContent(svg)
   const {x:x0,y:y0,width,height}=await page.locator('svg').first().boundingBox()
   const left=x0+.15*width,top=y0+height*.48
   const frame=()=>page.evaluate(async()=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const stage=document.querySelector('[data-stage]')
    return [...stage.children].map(node=>node.outerHTML).join('')
   })
   const result=[]
   await page.mouse.move(left,top)
   await page.mouse.down()
   for(let i=1;i<=18;i++){
    await page.mouse.move(left+110*i*Math.PI/9,top+135*Math.sin(i*Math.PI/9))
    result.push(await frame())
   }
   await page.mouse.up()
   result.push(await frame())
   assert.equal(result.at(-1),result.at(-2),'Release moved the camera')
   assert(new Set(result).size>10,'Stationary orbit')
   await page.keyboard.press('Home')
   result.push(await frame())
   const handle=page.locator('[data-handle]').first()
   if(!await handle.count())return result
   const box=await handle.boundingBox()
   const x=box.x+box.width/2,y=box.y+box.height/2
   await page.mouse.move(x,y)
   await page.mouse.down()
   const start=result.at(-1)
   for(const [dx,dy] of [[-60,65],[110,15],[-85,-85],[40,-55],[0,0]]){
    await page.mouse.move(x+dx,y+dy)
    result.push(await frame())
   }
   await page.mouse.up()
   assert(result.slice(-5).some(s=>s!==start),'Stationary handle')
   result.push(await frame())
   return result
  }
  for(const id of ['saddle','catenoid','torus-and-fundamental-cycles','M11-C','M12-A','M12-C','C10-C']){
   const input=read(id,require('../gallery/sources.json').find(r=>r.id===id).folder)
   for(const theme of ['light','dark']){
    const opts={theme,format:'interactive-svg'}
    const old=sdk.createRevision(input,opts,{generateDiagram:prior})
    const now=sdk.createRevision(input,opts)
    assert(now.artifact.length<old.artifact.length)
    assert.equal(now.artifact.split('<script')[0],old.artifact.split('<script')[0])
    assert.equal(sdk.rebuildRevision(old.manifest).artifact,old.artifact)
    const saved=await studio.evaluate(text=>window.dd.recover(text),sdk.shareRevision(old.manifest,old.artifact))
    assert.equal(saved.revisionId,old.manifest.revisionId)
    const actual=await poses(now.artifact),expected=await poses(old.artifact)
    for(const [i,target] of expected.entries())assert(actual[i]===target,id+' '+theme+' ordered shape mismatch at '+i)
    console.log(id,theme,expected.length,'ordered frames and prior revision passed')
   }
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
