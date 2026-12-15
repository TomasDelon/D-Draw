'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(__dirname+'/../output/gallery/D-Draw.html').href
;(async()=>{
 const b=await chromium.launch()
 try{
 const p=await b.newPage({offline:true,viewport:{width:1100,height:850}})
 await p.goto(url)
 await p.selectOption('#scope','draft')
 const issues=await p.evaluate(async()=>{
  const failures=[]
  for(const {row} of document.querySelectorAll('article')){
   const raw=Uint8Array.from(atob(row.svg),c=>c.charCodeAt(0))
   const text=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
   const doc=new DOMParser().parseFromString(text,'image/svg+xml')
   if(doc.querySelector('parsererror')||!doc.querySelector('#art [data-drag]'))failures.push(row.id)
  }
  return failures
 })
 assert.deepEqual(issues,[])
 for(const [section,n] of Object.entries({Mathematics:60,Physics:42,Engineering:42,'Computer science':48})){
  await p.selectOption('#section','@'+section)
  const tiles=p.locator('article')
  assert.equal(await tiles.count(),n)
  const tile=tiles.first()
  await tile.evaluate(el=>el.scrollIntoView({block:'center'}))
  const f=tile.frameLocator('iframe'),handle=f.locator('[data-drag=phase]')
  await handle.waitFor({timeout:4000})
  const box=await handle.boundingBox()
  await p.mouse.move(box.x+box.width/2,box.y+box.height/2)
  await p.mouse.down();await p.mouse.move(box.x+65,box.y+box.height/2,{steps:5});await p.mouse.up()
  assert.ok((await handle.boundingBox()).x>box.x+25)
  await tile.getByLabel('Show source').click({timeout:3000})
  assert.equal(await tile.locator('pre').textContent(),await tile.evaluate(el=>el.row.source))
  await tile.getByLabel('Show figure').click()
  console.log(section,n)
 }
 }finally{await b.close()}
})()
