'use strict'
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const test=require('node:test')
const sdk=require('../sdk')
const engines=require('../sdk/node_modules/playwright')
const cards=require('../gallery/atelier.cjs').additions()
const entries=['rack-and-pinion','critical-angle','binary-remainders','kepler-areas'].map(name=>{
 const id='lab-'+name
 return {source:cards.find(c=>c.id===id).source,title:require('../gallery/atelier-es.json')[id][0]}
})
const dir=path.resolve(__dirname,'../output/atelier')
fs.mkdirSync(dir,{recursive:true})
const output=path.join(dir,'Preview.html')
fs.writeFileSync(output,sdk.compileSheet(entries,{lang:'es'}))
for(const name of ['chromium','firefox','webkit']){
 test(name+' · offline handout retains the source, animated viewer and exact downloadable compiler bytes',async()=>{
  const browser=await engines[name].launch()
  try{
   const p=await browser.newPage({offline:name!=='webkit',reducedMotion:'reduce',viewport:{width:728,height:760}})
   const errors=[]
   p.setDefaultTimeout(7500)
   p.on('pageerror',err=>errors.push(err.message))
   p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
   await p.route(/^https?:/,r=>r.abort())
   await p.goto(pathToFileURL(output).href)
   assert.equal(await p.locator('article').count(),4)
   const card=p.locator('article').nth(2)
   const machine=card.frameLocator('iframe')
   await machine.locator('[data-prefix="3"]').click()
   await machine.locator('[data-cursor="3"]:visible').waitFor()
   const first=p.locator('article').first()
   await first.locator('summary').click()
   assert.equal(await first.locator('pre').textContent(),entries[0].source)
   const svg=sdk.generateDiagram(entries[0].source,{theme:'dark',format:'interactive-svg'}).svg
   for(const [index,expected] of [entries[0].source+'\n',svg].entries()){
    const [download]=await Promise.all([p.waitForEvent('download'),first.locator('a').nth(index).click()])
    assert.ok(fs.readFileSync(await download.path(),'utf8')===expected)
   }
   for(const width of [320,390,728,1450]){
    await p.setViewportSize({width,height:700})
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
   }
   assert.deepEqual(errors,[])
  }finally{await browser.close()}
 })
}
