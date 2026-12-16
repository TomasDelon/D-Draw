'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chromium}=require('../sdk/node_modules/playwright')
const url=file=>pathToFileURL(path.resolve(__dirname,'../output/water',file)).href
const ids=['tank','drop','press','flow','vessels','jet','float','standing']
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  for(const width of [390,1120]){
   await page.setViewportSize({width,height:820})
   await page.goto(url('index.html'))
   assert.equal(page.frames().length,9)
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   for(const [i,id] of ids.entries()){
    const b=page.locator('button').nth(i)
    await b.click()
    assert.equal(await page.locator('pre').nth(i).textContent(),fs.readFileSync(path.resolve(__dirname,'../sdk/examples/scenes',id+'.dd'),'utf8'))
    await b.click()
   }
  }
  await page.setViewportSize({width:640,height:440})
  await page.emulateMedia({reducedMotion:'reduce'})
  for(const [id,x,y,dx,dy] of [
   ['tank',240,235,48,0],['press',144,216,0,-45],['press',439,96,0,12],
   ['vessels',327,150,0,-24],['jet',202,116,0,42],['float',300,210,0,10],['standing',320,159,0,60]
  ]){
   await page.goto(url(id+'-interactive.svg'))
   const pose=()=>page.evaluate(()=>Array.from(document.querySelectorAll('[data-bind]'),n=>n.outerHTML).join(''))
   const initial=await pose()
   await page.mouse.move(x,y);await page.mouse.down()
   await page.mouse.move(x+dx,y+dy,{steps:4});await page.mouse.up()
   assert.ok(initial!==await pose(),'drag '+id+' '+x)
   await page.keyboard.press('Home')
   assert.ok(initial===await pose(),'reset '+id)
  }
  await page.emulateMedia({reducedMotion:'no-preference'})
  for(const id of ids){
   if(id==='vessels')continue
   await page.goto(url(id+'-animated.svg'))
   const changed=await page.evaluate(()=>{
    const svg=document.documentElement
    svg.pauseAnimations()
    const sample=time=>{
     svg.setCurrentTime(time)
     return Array.from(document.querySelectorAll('path,rect,circle,g'),el=>{
      const b=el.getBBox(),m=el.getCTM()
      return [b.x,b.y,b.height,m.e,m.f]
     }).flat().join(',')
    }
    return sample(0)!==sample(.7)
   })
   assert(changed,'SMIL motion '+id)
  }
  assert.deepEqual(errors,[])
  console.log('Offline HTML at two widths, source toggles, seven drags and resets, seven script-free animations passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
