'use strict'
// Linux local comparison. Run in its own Node process to count only the
// Chromium process tree for this trial. PSS includes renderer caches.
const fs=require('node:fs'),path=require('node:path')
const {gzipSync}=require('node:zlib')
const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require('../sdk')
const md=xs=>xs.slice().sort((a,b)=>a-b)[Math.floor(xs.length/2)]
function memory(){
 let kib=0,procs=0
 const seen=new Set()
 function scan(pid){
  if(seen.has(pid))return
  seen.add(pid)
  try{
   if(pid!==process.pid){
    kib+=Number(/^Pss:\s+(\d+)/m.exec(fs.readFileSync('/proc/'+pid+'/smaps_rollup','utf8'))[1])
    procs++
   }
   for(const tid of fs.readdirSync('/proc/'+pid+'/task')){
    const children=fs.readFileSync('/proc/'+pid+'/task/'+tid+'/children','utf8').trim()
    if(children)for(const child of children.split(/\s+/))scan(+child)
   }
  }catch(e){if(!['ENOENT','ESRCH'].includes(e.code))throw e}
 }
 scan(process.pid)
 assert(procs>0,'Run on Linux with access to child process memory counters')
 return Math.round(kib/1024)
}
async function run(directory){
 const dir=path.resolve(directory)
 const html=fs.readFileSync(path.join(dir,'index.html'))
 const b=await chromium.launch()
 try{
  const p=await b.newPage({viewport:{width:1440,height:940}})
  const errors=[],rounds=[]
  const session=await p.context().newCDPSession(p)
  async function retained(){
   await session.send('HeapProfiler.collectGarbage')
   const {usedSize}=await session.send('Runtime.getHeapUsage')
   const {documents,nodes,jsEventListeners}=await session.send('Memory.getDOMCounters')
   return {heapMiB:+(usedSize/1048576).toFixed(2),documents,nodes,jsEventListeners}
  }
  p.on('pageerror',err=>errors.push(err.message))
  await p.route('https://atlas.test/**',route=>route.fulfill({path:path.join(dir,new URL(route.request().url()).pathname.slice(1)||'index.html')}))
  await p.goto('https://atlas.test/',{waitUntil:'domcontentloaded'})
  await p.frameLocator('iframe').first().locator('svg').first().waitFor()
  const firstMs=await p.evaluate(()=>Math.round(performance.now()))
  await p.waitForTimeout(500)
  const initial=await retained()
  for(let n=0;n<24;n++){
   for(const query of ['scene-salts','scene-flow','studio-flight','']){
    await p.locator('input[type=search]').fill(query)
    await p.frameLocator('iframe').first().locator('svg').first().waitFor()
    await p.waitForTimeout(200)
   }
   await p.waitForTimeout(500)
   const frames=await p.locator('iframe').count()
   assert(frames>0&&frames<18)
   rounds.push({frames,pssMiB:memory()})
  }
  await p.waitForTimeout(5000)
  const idleMiB=memory(),final=await retained(),collectedMiB=memory()
  assert.deepEqual(errors,[])
  return {directory,bytes:html.length,gzip:gzipSync(html).length,firstMs,idleMiB,initial,final,collectedMiB,rounds}
 }finally{await b.close()}
}
function compilation(id){
 const source=fs.readFileSync(path.join(__dirname,'../sdk/examples/verification/recovered',id+'.dd'),'utf8')
 let svg
 const times=Array.from({length:11},()=>{
  const t=performance.now()
  const result=sdk.generateDiagram(source,{theme:'dark',mode:'compiled',format:'interactive-svg'})
  const ms=performance.now()-t
  if(svg)assert.equal(result.svg,svg)
  svg=result.svg
  return +ms.toFixed(2)
 })
 return {id,bytes:Buffer.byteLength(svg),gzip:gzipSync(svg).length,firstMs:times[0],medianRepeatMs:md(times.slice(1))}
}
;(async()=>{
 const directories=process.argv.slice(2)
 if(!directories.length)directories.push('output/gallery/site')
 for(const id of ['lens-rays','diagonal-slice','saddle-rulings','fringes-screen','caffeine-response'])console.log(JSON.stringify(compilation(id)))
 for(const dir of directories)console.log(JSON.stringify(await run(dir)))
})()
