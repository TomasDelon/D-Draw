'use strict'
const assert=require('node:assert/strict')
const test=require('node:test')
const {chromium}=require('../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const file=require('node:path').resolve(process.argv[2]||__dirname+'/../output/atelier/Selection.html')
test('a finger can scroll across the gallery without taking over a direct drag',async()=>{
 const browser=await chromium.launch()
 try{
  const p=await browser.newPage({offline:true,isMobile:true,hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
  const cdp=await p.context().newCDPSession(p)
  await p.goto(pathToFileURL(file).href+'?lang=es')
  const swipe=async(x,y,dx,dy)=>{
   async function touch(type,k){
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+k*dx,y:y+k*dy}]})
   }
   await touch('touchStart',0)
   for(let j=1;j<=6;j++)await touch('touchMove',j/6)
   await touch('touchEnd',1)
  }
  for(const id of ['lab-kepler-areas','lab-critical-angle','lab-rack-and-pinion','scene-lorenz','lab-binary-remainders']){
   await p.locator('input').fill(id)
   const card=p.locator('#'+id)
   await card.locator('iframe').waitFor()
   await card.getByLabel('Ver código').tap()
   const frame=card.frameLocator('iframe')
   await frame.locator('svg').first().waitFor()
   await p.evaluate(()=>scrollTo(0,0))
   if(id==='lab-kepler-areas'){
    const handle=frame.locator('[data-control]').first()
    const drawing=card.locator('iframe')
    const hit=handle.locator('circle').first()
    const dot=await hit.boundingBox(),pad=await drawing.evaluate(e=>parseFloat(getComputedStyle(e).padding))
    const x=dot.x+dot.width/2+pad,y=dot.y+dot.height/2+pad
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x-44,y+14);await p.mouse.up()
    await p.waitForTimeout(100)
    assert.ok(+await handle.getAttribute('aria-valuenow')<500,'mouse drag changes focus')
    // CDP applies the offset twice for touch on a cross-process file
    // iframe. Align the origins for this drag, restore before scrolling.
    await drawing.evaluate(e=>{e.style.cssText='position:fixed;inset:0 auto auto 0;padding:0;width:334px;height:334px;z-index:10'})
    const target=await hit.boundingBox()
    await swipe(target.x+target.width/2,target.y+target.height/2,50,12)
    await p.waitForTimeout(100)
    assert.ok(+await handle.getAttribute('aria-valuenow')>514,'touch drag changes focus')
    await drawing.evaluate(e=>e.removeAttribute('style'))
    assert.ok(await p.evaluate(()=>scrollY<2),'handle does not scroll the page')
   }
   const box=await card.locator('iframe').boundingBox()
   await swipe(box.x+34,box.y+box.height-45,0,-169)
   await p.waitForTimeout(310)
   const scroll=await p.evaluate(()=>scrollY)
   console.log(id,scroll)
   assert.ok(scroll>60,id+' page scroll')
  }
 }finally{await browser.close()}
})
