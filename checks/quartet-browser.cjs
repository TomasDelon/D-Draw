'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const url=file=>pathToFileURL(path.resolve(__dirname,'..',file)).href
const target='output/quartet/'
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,reducedMotion:'reduce',viewport:{width:720,height:540}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const [id,x,y] of [['lorenz',350,250],['caustic',177,294],['disk',242,350],['membrane',350,250]]){
   const file=target+id+'-interactive.svg'
   await page.goto(url(file))
   if(id==='membrane'){
    await page.keyboard.press('Home')
    await page.locator('canvas').waitFor()
   }
   const state=()=>page.evaluate(()=>document.querySelector('canvas')?.toDataURL()??Array.from(document.querySelectorAll('path,circle'),el=>['cx','cy','d'].map(k=>el.getAttribute(k))).join('|'))
   const original=await state()
   const count=await page.locator('path').count()
   await page.mouse.move(x,y)
   await page.mouse.down()
   await page.mouse.move(x+92,y-54,{steps:10})
   await page.mouse.up()
   await page.waitForTimeout(100)
   assert.ok(await state()!==original,id+' drag')
   assert.equal(await page.locator('path').count(),count)
   await page.keyboard.press('Home')
   await page.waitForTimeout(100)
   assert.ok(await state()===original,id+' reset')
   await page.mouse.wheel(0,-400)
   await page.waitForFunction(()=>document.documentElement.viewBox.baseVal.width<720)
   await page.mouse.dblclick(20,20)
   await page.waitForFunction(()=>document.documentElement.viewBox.baseVal.width===720)
   if(id!=='disk'){
    await page.keyboard.press('Space')
    await page.waitForTimeout(250)
    assert.ok(await state()!==original,id+' playback')
   }
   await page.goto(url(target+id+'-animated.svg'))
   assert.equal(await page.locator('script').count(),0)
   await page.evaluate(()=>document.documentElement.pauseAnimations())
   const seek=t=>page.evaluate(t=>{
    document.documentElement.setCurrentTime(t)
    const poses=document.querySelectorAll('g[display]')
    if(poses.length)return Array.from(poses,e=>getComputedStyle(e).display).join('|')
    return Array.from(document.querySelectorAll('path,circle'),e=>e.getAttribute('d')?e.getTotalLength():e.cx.animVal.value).join('|')
   },t)
   const start=await seek(0)
   if(id!=='disk')assert.ok(start!==await seek(.7),id+' SMIL')
   assert.ok(start===await seek(0),id+' seek')
   console.log(id,'gestures, zoom, reset, seek passed')
  }
  await page.goto(url(target+'index.html'))
  for(const [i,id] of ['lorenz','caustic','disk','membrane'].entries()){
   const card=page.locator('section').nth(i)
   await card.hover()
   await card.locator('button').click()
   assert.equal(await card.locator('pre').textContent(),fs.readFileSync(path.resolve(__dirname,'../sdk/examples/scenes',id+'.dd'),'utf8'))
   await card.locator('button').click()
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
