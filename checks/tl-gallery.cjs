'use strict'
// Check the syllabus and exercise the actual offline editor worker. A successful
// preview in Node alone does not establish that the browser has all modules.
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const {pathToFileURL}=require('node:url')
const sdk=require('../sdk')
const entries=require('../gallery/tl.cjs').entries()
const index=fs.readFileSync(path.join(__dirname,'../docs/TL.md'),'utf8')
const lines=index.split('\n').filter(line=>/^\| [FRGAS]\d\d \|/.test(line))
const ids=Object.entries({F:7,R:19,G:10,A:9,S:5}).flatMap(([key,n])=>Array.from({length:n},(_,i)=>key+String(i+1).padStart(2,'0')))
assert.deepEqual(lines.map(line=>line.slice(2,5)),ids)
const files=new Set()
for(const line of lines){
 const matches=[...line.matchAll(/\(\.\.\/sdk\/examples\/(tl\/[\w-]+\/[\w-]+\.dd)\)/g)]
 assert.ok(matches.length,line)
 for(const [,file] of matches)files.add(file)
}
assert.deepEqual(files,new Set(entries.map(r=>r.file)))
async function main(){
 const engine=process.env.STUDIO_BROWSER||'chromium'
 const browser=await require('../sdk/node_modules/playwright')[engine].launch()
 try{
  const page=await browser.newPage({offline:engine!=='webkit',reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.route(/^https?:/,route=>{errors.push(route.request().url());return route.abort()})
  await page.goto(pathToFileURL(path.resolve(__dirname,'../output/gallery/TL.html')).href)
  assert.deepEqual(await page.locator('article').evaluateAll(cards=>cards.map(c=>c.id)),entries.map(r=>r.id))
  await page.evaluate(async()=>{
   const binary=Uint8Array.from(atob(document.getElementById('dd-compiler').textContent),c=>c.charCodeAt(0))
   const stream=new Blob([binary]).stream().pipeThrough(new DecompressionStream('gzip'))
   const url=URL.createObjectURL(new Blob([await new Response(stream).arrayBuffer()],{type:'text/javascript'}))
   const worker=new Worker(url)
   function receive(){
    return new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>reject(Error('Editor timed out')),20000)
     worker.onmessage=({data})=>{clearTimeout(timer);resolve(data)}
     worker.onerror=e=>{clearTimeout(timer);reject(Error(e.message))}
    })
   }
   if(!(await receive()).ready)throw Error('Missing compiler')
   URL.revokeObjectURL(url)
   window.checkSource=async source=>{
    worker.postMessage({id:1,source,format:'interactive-svg'})
    return receive()
   }
  })
  let lowered=0
  for(const {id,source} of entries){
   const r=await page.evaluate(s=>window.checkSource(s),source)
   assert.ok(!r.error,id+' '+r.error)
   assert.doesNotMatch(r.svg,/NaN|Infinity|<text\b/,id)
   if(r.portable)assert.equal(sdk.recoverRevision(r.portable).manifest.source.input,source,id)
   const result=sdk.lowerGraph(source)
   if(result){
    assert.ok(result.standalone,id)
    for(const theme of ['dark','light']){
     const a=sdk.sampleDrawing(source,.55,{theme})
     assert.equal(a.observations.layoutWarnings,undefined,id)
     assert.ok(a.svg===sdk.sampleDrawing(result.source,.55,{theme}).svg,id)
    }
    lowered++
   }
  }
  assert.deepEqual(errors,[])
  console.log(engine,ids.length,'topics,',entries.length,'offline recompilations,',lowered,'editable transformations')
 }finally{await browser.close()}
}
module.exports=main
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1})
