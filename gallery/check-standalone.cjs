'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {generateDiagram}=require('../sdk')
const {read}=require('./language.cjs')
const entries=require('./sources.json')
function marks(svg){
 svg.pauseAnimations()
 svg.setCurrentTime(0)
 const map=svg.getScreenCTM().inverse()
 return [...svg.querySelectorAll('use[href^="#dd-mark-"]')].flatMap(el=>{
  const bounds=el.getBoundingClientRect()
  if(!bounds.width||!bounds.height||getComputedStyle(el).visibility==='hidden')return []
  const a=new DOMPoint(bounds.left,bounds.top).matrixTransform(map)
  const b=new DOMPoint(bounds.right,bounds.bottom).matrixTransform(map)
  return [[el.getAttribute('href'),a.x,a.y,b.x,b.y]]
 })
}
async function run(){
 const browser=await chromium.launch()
 const dir=fs.mkdtempSync(require('node:os').tmpdir()+'/standalone-')
 try{
  const gallery=await browser.newPage({offline:true,viewport:{width:375,height:720}})
  const single=await browser.newPage({offline:true,viewport:{width:768,height:600}})
  const errors=[]
  for(const p of [gallery,single]){p.setDefaultTimeout(5000);p.on('pageerror',e=>errors.push(e.message))}
  await gallery.goto(pathToFileURL(__dirname+'/../output/gallery/D-Draw.html').href)
  const cards=gallery.locator('article')
  const rows=await cards.evaluateAll(els=>els.map(e=>({id:e.row.id,format:e.row.format})))
  const ids=process.argv.includes('--all')?await cards.evaluateAll(async els=>{
   const ids=[]
   for(const e of els){
    const bytes=Uint8Array.from(atob(e.row.svg),c=>c.charCodeAt(0))
    const svg=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
    if(svg.split('<script')[0].includes('href="#dd-mark-'))ids.push(e.row.id)
   }
   return ids
  }):require('./computed-ids.cjs')
  assert(ids.length)
  let total=0
  for(const id of ids){
   const index=rows.findIndex(r=>r.id===id)
   const card=cards.nth(index)
   await card.evaluate(c=>c.scrollIntoView({block:'center'}))
   const path=dir+'/'+id+'.svg'
   fs.writeFileSync(path,generateDiagram(read(id,entries.find(r=>r.id===id).folder),{format:rows[index].format,theme:'dark'}).svg)
   await single.goto(pathToFileURL(path).href)
   const reference=await single.locator('svg').first().evaluate(marks)
   const actual=await card.frameLocator('iframe').locator('svg').first().evaluate(marks)
   assert(reference.length,id+' missing standalone marks')
   assert.deepEqual(actual.map(m=>m[0]),reference.map(m=>m[0]),id)
   for(const [i,m] of reference.entries())for(let j=1;j<=4;j++)
    assert(Math.abs(m[j]-actual[i][j])<.1,id+' displaced '+m[0]+' '+m[j]+' vs '+actual[i][j])
   total+=reference.length
  }
  assert.deepEqual(errors,[])
  console.log(ids.length+' standalone SVGs and '+total+' local marks matched the gallery')
 }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
}
run().catch(e=>{console.error(e);process.exitCode=1})
