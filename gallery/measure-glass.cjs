'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const {read}=require('./language.cjs')
const sdk=require('../sdk')
const previous=require('../sdk/generation.cjs').previousFacetVisibility
const trace=require('./trace-gesture.cjs')
async function run(){
 const browser=await chromium.launch()
 const results=[],viewport={width:720,height:540}
 try{
  for(const id of ['M12-C','M12-A']){
   const source=read(id,'atlas'),options={theme:'dark',format:'interactive-svg'}
   const versions=[previous(source,options).svg,sdk.generateDiagram(source,options).svg]
   assert.equal(versions[0].split('<script')[0],versions[1].split('<script')[0])
   for(let round=0;round<3;round++)for(const i of round%2?[1,0]:[0,1]){
    const page=await browser.newPage({offline:true,viewport})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    const svg=versions[i]
    const row={id,round,version:i?'shared':'previous',bytes:Buffer.byteLength(svg)}
    for(const orbit of [true,false]){
     await page.setContent(svg)
     const b=await page.locator(orbit?'svg':'[data-handle]').first().boundingBox()
     const {pointerToPaint}=await trace(page,{x:b.x+b.width*(orbit?.16:.5),y:b.y+b.height*.5,orbit})
     row[orbit?'orbit':'handle']=pointerToPaint
    }
    await page.close()
    assert.deepEqual(errors,[])
    results.push(row)
    console.log(id,round,row.version,row.bytes,...[row.orbit,row.handle].map(v=>[v.samples.length,v.median,v.p95].join('/')))
   }
  }
  for(const before of results.filter(r=>r.version==='previous')){
   const after=results.find(r=>r.version==='shared'&&r.id===before.id&&r.round===before.round)
   for(const kind of ['orbit','handle'])assert.equal(before[kind].samples.length,after[kind].samples.length)
  }
  fs.mkdirSync('output/gallery',{recursive:true})
  fs.writeFileSync('output/gallery/glass.json',JSON.stringify({platform:process.platform,arch:process.arch,chromium:browser.version(),viewport,results},null,2)+'\n')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
