'use strict'
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const {read}=require('./language.cjs')
const {generateDiagram}=require('../sdk')
const entries=require('./sources.json')
const out=__dirname+'/../output/gallery/references'
const cases=[
 ['spring','drag(1.6,','drag(0,',-120,0],
 ['rolling','drag(2.24,','drag(0,',85,55],
 ['uniform','parameter(2.55,','parameter(3.35,',-95,0],
 ['product','drag(.95,','drag(0,',-115,0]
]
async function run(){
 fs.mkdirSync(out,{recursive:true})
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:720,height:540}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const [id,from,to,dx,dy] of cases){
   const source=read(id,entries.find(row=>row.id===id).folder)
   assert(source.includes(from))
   for(const [pose,input] of [['coincident',source.replace(from,to)],['rest',source]]){
    const {svg}=generateDiagram(input,{theme:'dark',format:'interactive-svg'})
    await page.setContent('<style>body{background:#101010}</style>'+svg)
    const root=page.locator('svg').first()
    const capture=name=>root.screenshot({path:out+'/'+id+'-'+name+'.png'})
    await capture(pose)
    if(pose==='coincident')continue
    const handle=root.locator('[data-handle]').first()
    const r=await handle.boundingBox()
    const x=r.x+r.width/2,y=r.y+r.height/2
    await page.mouse.move(x,y)
    await page.mouse.down()
    await page.mouse.move(x+dx,y+dy,{steps:10})
    await page.mouse.up()
    await page.mouse.move(0,0)
    await page.waitForTimeout(100)
    const after=await handle.boundingBox()
    assert(Math.hypot(r.x-after.x,r.y-after.y)>5,id)
    await capture('drag')
    console.log(id+' captured')
   }
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
