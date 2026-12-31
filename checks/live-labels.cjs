'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {generateDiagram}=require('../sdk')
const engines=require('../sdk/node_modules/playwright')

// Validate the actual ink. A text slot can still be present when the player
// has faded its MathJax outline out and the fallback text is transparent.
async function readLabels(svg,expected,phase){
 const found=await svg.evaluate(root=>{
  const canvas=root.querySelector('#canvas')
  const labels=[...canvas.querySelectorAll('text')].filter(n=>!n.closest('[data-md-exiting]'))
  const inks=[...canvas.querySelectorAll('[data-mathjax-label]')].filter(n=>
   n.querySelector('[data-mml-node] path')&&!n.closest('[data-md-exiting]')&&
   n.getBoundingClientRect().width>0&&n.getBoundingClientRect().height>0&&
   +getComputedStyle(n).opacity>.25&&getComputedStyle(n).visibility==='visible')
  return labels.map(n=>{
   const box=n.getBoundingClientRect()
   const near=inks.filter(layer=>{
    const b=layer.getBoundingClientRect()
    return Math.hypot((b.x+b.width/2)-(box.x+box.width/2),(b.y+b.height/2)-(box.y+box.height/2))<Math.max(4,b.height*.45)
   })
   return [n.textContent,near.length,getComputedStyle(n).fillOpacity]
  }).sort()
 })
 assert.deepEqual(found,[...expected].sort().map(letter=>[letter,1,'0']),phase)
}
async function dragLabels(page,svg,letters){
 const handle=svg.locator('#canvas [data-control]').first()
 await handle.waitFor()
 const box=await handle.boundingBox()
 const x=box.x+box.width/2,y=box.y+box.height/2
 const before=await svg.locator('#canvas text').filter({hasText:'C'}).first().getAttribute('transform')
 await readLabels(svg,letters,'initial')
 await page.mouse.move(x,y)
 await page.mouse.down()
 await page.mouse.move(x+52,y+15,{steps:5})
 // Wait longer than the player's exit transition, while still holding C.
 await page.waitForTimeout(300)
 await readLabels(svg,letters,'during drag')
 assert.notEqual(await svg.locator('#canvas text').filter({hasText:'C'}).first().getAttribute('transform'),before)
 await page.mouse.up()
 await page.waitForTimeout(320)
 await readLabels(svg,letters,'after release')
 await page.mouse.move(2,2)
 await page.mouse.move(x+52,y+15)
 await page.waitForTimeout(250)
 await readLabels(svg,letters,'after hover')
 await handle.press('ArrowRight')
 await page.waitForTimeout(250)
 await readLabels(svg,letters,'after keyboard movement')
 const canvas=svg.locator('#canvas')
 const view=await canvas.getAttribute('viewBox')
 await canvas.dispatchEvent('wheel',{deltaY:-65,clientX:240,clientY:180,bubbles:true,cancelable:true})
 await page.waitForTimeout(250)
 assert.notEqual(await canvas.getAttribute('viewBox'),view,'zoom reached the drawing')
 await readLabels(svg,letters,'after zoom')
}
async function run(engine){
 const browser=await engines[engine].launch()
 try{
  const lesson=fs.readFileSync(require.resolve('../gallery/studies/review/triangle-altitude.dd'),'utf8').trim()
  for(const [source,letters] of [['liveMath();C=drag(0,0);names()','C'],[lesson,'ABCH']])for(const reducedMotion of ['no-preference','reduce']){
   const p=await browser.newPage({viewport:{width:640,height:360},reducedMotion})
   const svg=generateDiagram(source,{format:'interactive-svg',theme:'dark'}).svg
   await p.goto('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg))
   await dragLabels(p,p.locator('svg').first(),letters)
   await p.close()
  }
  console.log(engine,'standalone MathJax drag passed with and without motion')
 }finally{await browser.close()}
}
if(require.main===module)(async()=>{
 for(const engine of process.argv.length>2?process.argv.slice(2):['chromium','firefox','webkit'])await run(engine)
})().catch(error=>{console.error(error);process.exitCode=1})
module.exports={dragLabels}
