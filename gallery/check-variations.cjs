'use strict'
// Exercise real code-panel edits, not just the generator that declares them.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const {additions}=require('./atelier.cjs')
const {vary}=require('../sdk/example-variant.cjs')
const browsers=require('../sdk/node_modules/playwright')
const pageURL=pathToFileURL(path.resolve(process.argv[2]||__dirname+'/../output/gallery/D-Draw.html')).href+'?lang=es'
for(const name of (process.env.ENGINES||'chromium,firefox,webkit').split(',')){
 test(name+' · each proposed change updates the live SVG and downloadable source, and reverses',async()=>{
  const browser=await browsers[name].launch()
  try{
   const p=await browser.newPage({offline:name!=='webkit',reducedMotion:'reduce',viewport:{width:375,height:844}})
   p.setDefaultTimeout(12000)
   const errors=[],workers=[]
   p.on('pageerror',e=>errors.push(e.message))
   p.on('worker',w=>workers.push(w))
   await p.route(/^https?:/,r=>{errors.push(r.request().url());r.abort()})
   await p.goto(pageURL)
   await p.locator('[data-edition="lab"]').click()
   const entries=additions()
   assert.equal(await p.locator('article').count(),entries.length)
   let checked=0
   for(const {id,source,variant} of entries){
    try{
     const card=p.locator('#'+id)
     await p.locator('input').fill(id)
     await card.frameLocator('iframe').locator('svg').first().waitFor()
     await card.getByLabel('Ver código').click()
     const old=await card.locator('iframe').getAttribute('src')
     const button=card.locator('.experiment')
     await button.click()
     await card.locator('.experiment:enabled[aria-pressed=true]').waitFor()
     const changed=vary(id,source)
     assert.equal(await card.locator('.message.error').count(),0,await card.locator('.message').textContent())
     assert.ok((await card.locator('pre').textContent())===changed)
     assert.equal(await card.locator('mark').textContent(),variant.to)
     assert.ok(await card.locator('a[download]').evaluate(a=>decodeURIComponent(a.href.split(',').slice(1).join(','))===a.closest('.source').querySelector('pre').textContent+'\n'))
     await card.getByLabel('Ocultar código').click()
     await card.frameLocator('iframe').locator('svg').first().waitFor()
     assert.notEqual(await card.locator('iframe').getAttribute('src'),old)
     assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
     await card.getByLabel('Ver código').click()
     await button.click()
     assert.ok((await card.locator('pre').textContent())===source)
     await card.getByLabel('Ocultar código').click()
     await card.frameLocator('iframe').locator('svg').first().waitFor()
     checked++
    }catch(error){throw Error(name+' '+id+' after '+checked+' cards: '+error.message)}
   }
   assert.equal(workers.length,1)
   assert.deepEqual(errors,[])
   console.log(name,checked,'variations')
  }finally{await browser.close()}
 })
}
