'use strict'
const {chromium,firefox,webkit}=require('../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url'),path=require('node:path')
const assert=require('node:assert/strict')
const {diff,latest}=require('../gallery/iteration.cjs')
const rows=require('../gallery/full.cjs').inventory(),expected=latest(rows)
const old=[{id:'one',source:'A'}],next=[{id:'one',source:'B'},{id:'two'}]
const report=diff(old,next,'sample')
assert.deepEqual(latest(next,report),[next[1]])
assert.throws(()=>latest(old,report),/Inventory changed/)
assert.throws(()=>diff(next,next,'sample'),/No new drawings/)
;(async()=>{
 const engine={chromium,firefox,webkit}[process.env.STUDIO_BROWSER||'chromium']
 const b=await engine.launch()
 try{
  // WebKit's offline flag blocks even file:// navigation on Linux.
  const p=await b.newPage({offline:engine!==webkit,reducedMotion:'reduce'})
  const errors=[]
  await p.route(/^https?:/,route=>{
   errors.push('Unexpected request to '+route.request().url())
   return route.abort()
  })
  p.on('pageerror',e=>errors.push(e.message))
  p.setDefaultTimeout(10000)
  const ids=()=>p.locator('article').evaluateAll(cards=>cards.map(c=>c.id))
  for(const file of ['Novedades.html','D-Draw.html']){
   await p.goto(pathToFileURL(path.resolve(__dirname,'../output/gallery',file)).href)
   if(file==='D-Draw.html')await p.locator('[data-edition=latest]').click()
   const grouped=[...new Set(expected.map(e=>e.group))].flatMap(group=>expected.filter(e=>e.group===group).map(e=>e.id))
   assert.deepEqual(await ids(),grouped)
   for(const width of [365,1050]){
    await p.setViewportSize({width,height:800})
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   }
   for(const {id,source} of expected){
    const c=p.locator('#'+id)
    await c.hover()
    await c.frameLocator('iframe').locator('svg:root').first().waitFor()
    const toggle=c.locator('.tools button').first()
    await toggle.click()
    assert.equal((await c.locator('pre').textContent()).trim(),source)
    await toggle.click()
   }
   await p.locator('input[type=search]').fill('world-sun')
   assert.deepEqual(await ids(),[])
   if(file==='D-Draw.html'){
    await p.locator('[data-edition=all]').click()
    assert.deepEqual(new Set(await ids()),new Set(rows.filter(r=>!r.variantOf).map(r=>r.id)))
   }
   console.log(file,expected.length,'verified')
  }
  assert.deepEqual(errors,[])
 }finally{await b.close()}
 await require('./tl-gallery.cjs')()
})()
