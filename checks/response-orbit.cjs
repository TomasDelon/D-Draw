'use strict'
const fs=require('node:fs'),path=require('node:path')
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const sdk=require('../sdk')
const files=require('../gallery/recovered.json').slice(-5)
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const width of [375,820]){
   const page=await b.newPage({offline:true,viewport:{width,height:620},reducedMotion:'reduce'})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   for(const [id] of files){
    const src=fs.readFileSync(path.join(__dirname,'../sdk/examples/verification/recovered',id+'.dd'),'utf8').trim()
    const {svg}=sdk.generateDiagram(src,{format:'interactive-svg',theme:'dark'})
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
    const state=()=>page.evaluate(async()=>{
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
     const layer=document.querySelector('[data-layer]')
     return {lines:[...layer.children].map(c=>c.getAttribute('d')),colors:[...layer.children].map(c=>c.getAttribute('fill')).sort(),
      haze:[...document.querySelectorAll('circle[opacity]')].map(c=>Number(c.getAttribute('opacity')))}
    })
    const before=await state()
    await page.mouse.move(width*.3,210)
    await page.mouse.down()
    await page.mouse.move(width*.65,283,{steps:6})
    await page.mouse.up()
    const after=await state()
    assert.notDeepEqual(after.lines,before.lines,id)
    assert.deepEqual(after.colors,before.colors)
    await page.keyboard.press('Home')
    assert.deepEqual((await state()).lines,before.lines,id)
    if(id==='tetrahedral')continue
    const location=async x=>page.evaluate(x=>{
     const p=new DOMPoint(x,505).matrixTransform(document.documentElement.getScreenCTM())
     return [p.x,p.y]
    },x)
    await page.mouse.move(...await location(456))
    await page.mouse.down()
    await page.mouse.move(...await location(264),{steps:6})
    await page.mouse.up()
    const reversed=await state()
    assert.deepEqual(reversed.lines,before.lines)
    assert.equal(before.haze.length,309)
    for(let i=0;i<308;i++)assert(Math.abs(before.haze[i]-reversed.haze[i^1])<.015,id+' reversal at '+i)
    await page.keyboard.press('Home')
    assert.deepEqual((await state()).haze,before.haze)
   }
   assert.deepEqual(errors,[])
   console.log(width,'orbit, fixed site colors, field reversal and Home passed')
   await page.close()
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
