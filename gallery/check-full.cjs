'use strict'
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const {inventory}=require('./full.cjs')
const {pathToFileURL}=require('node:url')
const dir=__dirname+'/../output/gallery/'
const target=process.argv[2]
async function main(){
 const entries=inventory()
 const ids=new Set(entries.map(r=>r.id))
 assert.equal(ids.size,entries.length)
 for(const [sub,prefix] of [['scenes','scene-'],['verification/automata-tex','machine-']]){
  for(const name of fs.readdirSync(__dirname+'/../sdk/examples/'+sub).filter(n=>n.endsWith('.dd')))
   assert(ids.has(prefix+name.slice(0,-3)),name)
 }
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:!target,viewport:{width:1250,height:840}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  await page.goto((target||pathToFileURL(dir+'D-Draw-Gallery.html').href)+'#scene-press')
  assert.equal(await page.locator('article').count(),entries.filter(r=>!r.variantOf).length)
  assert.deepEqual(await page.evaluate(()=>rows.map(r=>[r.id,r.source])),entries.map(r=>[r.id,r.source]))
  if(!target){
   const assets=await page.evaluate(()=>rows.flatMap(r=>[r.svg,r.us].filter(Boolean)))
   const site=fs.readFileSync(dir+'site/index.html','utf8')
   const manifest=JSON.parse(site.split('const {rows,palette,library}=')[1].split('\n')[0])
   const files=manifest.rows.flatMap(r=>[r.svg,r.us].filter(Boolean))
   assert.equal(files.length,assets.length)
   files.forEach((f,i)=>assert(fs.readFileSync(dir+'site/'+f).equals(Buffer.from(assets[i],'base64')),f))
  }
  for(const id of ['scene-press','scene-lorenz','machine-14','spring','M01-A']){
   if(id==='machine-14')await page.setViewportSize({width:365,height:790})
   const card=page.locator('#'+id)
   await card.scrollIntoViewIfNeeded()
   const frame=card.frameLocator('iframe')
   await frame.locator('svg').first().waitFor({timeout:10000})
   const url=await card.locator('iframe').getAttribute('src')
   const before=await card.boundingBox()
   const bounds=await card.locator('figure').boundingBox()
   assert.deepEqual(await card.locator('iframe').boundingBox(),bounds)
   await card.getByLabel('Show source').click()
   const panel=card.locator('.source')
   assert.deepEqual(await panel.boundingBox(),bounds,'Source replaces the drawing in place')
   assert.deepEqual(await card.boundingBox(),before,'Switching faces never reflows the grid')
   assert(await card.locator('figure').isHidden())
   assert(await panel.locator('pre').isVisible())
   assert.equal(await panel.locator('pre').evaluate(pre=>getComputedStyle(pre).overflow),'auto')
   const source=entries.find(r=>r.id===id).source
   assert.equal(await card.locator('pre').textContent(),source)
   const download=page.waitForEvent('download')
   await card.getByText('Save .dd').click()
   const saved=await download
   assert.equal(saved.suggestedFilename(),id+'.dd')
   assert.equal(fs.readFileSync(await saved.path(),'utf8').trim(),source)
   await card.getByLabel('Hide source').click()
   assert.equal(await card.locator('iframe').getAttribute('src'),url)
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  }
  const variants=entries.filter(r=>r.variantOf)
  const hidden=await page.evaluate(()=>rows.filter(r=>!document.getElementById(r.id)).map(r=>r.id))
  assert.deepEqual(hidden,variants.map(r=>r.id))
  for(const row of variants){
   const links=await page.evaluate(id=>rows.find(r=>r.id===id).related,row.variantOf)
   assert(links.includes(row.id))
  }
  for(const id of ['studio-chord','bisecting-a-chord']){
   await page.evaluate(id=>location.hash=id,id)
   await page.locator('#'+id).waitFor()
   const row=entries.find(r=>r.id===id)
   await page.locator('#'+id).getByLabel('Show source').click()
   assert.equal(await page.locator('#'+id+' pre').textContent(),row.source)
  }
  await page.locator('input').fill('scene-salts')
  assert.equal(await page.locator('article').count(),1)
  await page.frameLocator('iframe').locator('svg').first().waitFor()
  assert.deepEqual(errors,[])
  console.log(entries.length,'sources, linked views, downloads, search and responsive layout passed')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
