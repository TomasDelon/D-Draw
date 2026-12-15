const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const examples={...require('../sdk/test-molecular-geometry.cjs'),...require('../sdk/test-crystal.cjs')}
const path=require('node:path')
async function run(){
 const browser=await chromium.launch()
 try{
  await require('./study-sheet.cjs')(browser,'Molecular',examples,{bridge:'Bridged ring',fused:'Fused rings',stereo:'Directed bonds',form:'Resonance contributor I',alternate:'Resonance contributor II',spatial:'Linked atom selection',reaction:'Reversible first-order kinetics',crystal:'Periodic cell',vacancy:'Vacant body center'},id=>['reaction','crystal','vacancy','spatial'].includes(id)?'interactive-svg':'static-svg')
  const page=await browser.newPage({offline:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.goto(require('node:url').pathToFileURL(path.resolve('output/dd/Molecular.html')).href)
  await page.screenshot({path:'output/dd/molecular.png',fullPage:true})
  await page.goto(require('node:url').pathToFileURL(path.resolve('output/dd/molecular/spatial.svg')).href)
  for(const width of [365,940]){
   await page.setViewportSize({width,height:400})
   const selected=async key=>assert.equal(await page.locator('[data-key="'+key+'"][data-selected="true"]').count(),3)
   for(const view of ['spatial','skeletal','lewis']){
    await page.locator('[data-view="'+view+'"] [data-key="atom:H1"]').click()
    await selected('atom:H1')
    await page.locator('[data-view="'+view+'"] [data-key="atom:O"]').click()
    await selected('atom:O')
   }
   const point=()=>page.locator('[data-atom="0"]').getAttribute('transform')
   const initial=await point()
   const box=await page.locator('[data-view="spatial"] rect').boundingBox()
   const x=box.x+box.width*.15,y=box.y+box.height*.2
   await page.mouse.move(x,y);await page.mouse.down()
   await page.mouse.move(x+55,y+34,{steps:8});await page.mouse.up()
   await page.evaluate(()=>new Promise(requestAnimationFrame))
   assert.notEqual(await point(),initial)
   await selected('atom:O')
   await page.mouse.wheel(0,-100)
   await page.waitForFunction(()=>document.documentElement.viewBox.baseVal.width<600)
   await page.keyboard.press('Home')
   await page.evaluate(()=>new Promise(requestAnimationFrame))
   assert.equal(await point(),initial)
   await selected('atom:O')
  }
  await page.goto(require('node:url').pathToFileURL(path.resolve('output/dd/molecular/reaction.svg')).href)
  const handle=page.locator('[data-handle="0"]')
  const box=await handle.boundingBox()
  const read=()=>page.evaluate(()=>['P','Q'].map(id=>{
   const point=document.querySelector('circle[data-object="'+id+'"]')
   return [+point.getAttribute('cx'),+point.getAttribute('cy'),document.querySelector('text[data-object="'+id+'"]').textContent]
  }))
  const initial=await read()
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
  await page.mouse.down()
  await page.mouse.move(box.x+300,box.y+40,{steps:10})
  await page.mouse.up()
  await page.evaluate(()=>new Promise(requestAnimationFrame))
  const [a,b]=await read()
  assert.equal(a[0],b[0]);assert.ok(a[0]>initial[0][0]+80)
  assert.ok(a[1]>initial[0][1]&&b[1]<initial[1][1])
  assert.deepEqual([a[2],b[2]],['A','B'])
  assert.deepEqual(errors,[])
  console.log('Selection in all panels, spatial orbit, zoom and reset passed at both widths')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
