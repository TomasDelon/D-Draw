'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(__dirname+'/../output/gallery/Relations.html').href
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const width of [990,375]){
   const page=await b.newPage({offline:true,viewport:{width,height:820}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(url)
   for(let i=0;i<4;i++){
    const tile=page.locator('article').nth(i)
    await tile.evaluate(el=>el.scrollIntoView({block:'center'}))
    const f=tile.frameLocator('iframe'),handle=f.locator('[data-handle]')
    await handle.first().waitFor({timeout:4000})
    const path=name=>f.locator('path[data-object="'+name+'"]').first().getAttribute('d')
    const get=async j=>{const r=await handle.nth(j).boundingBox();return [r.x+r.width/2,r.y+r.height/2]}
    const drag=async(x,y,dx,dy)=>{
     await page.mouse.move(x,y)
     await page.mouse.down()
     await page.mouse.move(x+dx,y+dy,{steps:10})
     await page.mouse.up()
     await page.waitForTimeout(100)
    }
    const key=['W','F','W','S'][i],initial=await path(key)
    for(let j=0;j<(i===1?2:1);j++){
     const [x,y]=await get(j)
     const fixed=i===1?await get(1-j):null
     const positions=()=>f.locator('use[href^="#dd-mark-"]').evaluateAll(els=>els.map(e=>e.getAttribute('x')+','+e.getAttribute('y')))
     const old=await positions()
     await drag(x,y,i===1&&j?17:-[32,45,24,90][i],0)
     const [u,v]=await get(j)
     assert(Math.hypot(u-x,v-y)>8,i+' drag '+j+' '+errors.join())
     assert.notDeepEqual(await positions(),old)
     if(fixed)assert.deepEqual(await get(1-j),fixed)
    }
    if(i===1)assert.equal(await path(key),initial)
    else assert.notEqual(await path(key),initial)
    if(i===2){
     const disk=await path('C'),surface=await path('S')
     const r=await f.locator('svg').first().boundingBox()
     await drag(r.x+.75*r.width,r.y+r.height/2,36,-30)
     assert.equal(await path('C'),disk)
     assert.notEqual(await path('S'),surface)
    }
    await tile.hover()
    await tile.getByLabel('Show source').click({timeout:3000})
    assert.equal(await tile.locator('pre').textContent(),await tile.evaluate(t=>t.row.source))
    await tile.getByLabel('Show figure').click()
   }
   assert.deepEqual(errors,[])
   console.log(width,'independent drags, dependencies, orbit and sources passed')
   await page.close()
  }
 }finally{await b.close()}
})()
