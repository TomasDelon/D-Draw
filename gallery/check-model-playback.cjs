'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const sdk=require('../sdk')
const {read}=require('./language.cjs')
const entries=require('./sources.json')
const ids=process.argv.slice(2)
const all=ids[0]==='--models'
if(all){
 ids.length=0
 for(const {id,folder} of entries)if(sdk.inspectDrawing(read(id,folder),{details:true}).family==='model')ids.push(id)
}
if(!ids.length)ids.push('M01-A','M01-B','M01-C','M02-A','M02-B','M02-C','M03-A','M03-B','M03-C','convolution','product')
function marks(svg){
 return [...svg.matchAll(/<(circle|use) data-object="([^"]+)"[^>]*>/g)].flatMap(([s,type,id])=>{
  if(s.includes('data-handle')||s.includes('opacity="0"'))return []
  const a=type==='circle'?'c':''
  const value=name=>Number(s.match(new RegExp(' '+a+name+'="([^"]+)"'))[1])
  return [[id,value('x'),value('y')]]
 })
}
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:375,height:480}})
  const failures=[],orbits=[]
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  for(const id of ids)try{
   const src=read(id,entries.find(r=>r.id===id).folder)
   const motion=sdk.inspectDrawing(src,{details:true}).motion
   if(motion.camera&&!motion.variables.length&&!/orbitCamera\(|reveal\(|fade\(/.test(src)){
    await page.setContent(sdk.generateDiagram(src,{format:'interactive-svg'}).svg)
    const root=page.locator('svg').first()
    const pose=()=>root.evaluate(async svg=>{
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
     return [...svg.querySelectorAll('path[data-object]')].map(p=>p.getAttribute('d')).join('')
    })
    const before=await pose(),box=await root.boundingBox()
    await page.mouse.move(box.x+box.width*.34,box.y+box.height*.35)
    await page.mouse.down()
    await page.mouse.move(box.x+box.width*.62,box.y+box.height*.5,{steps:5})
    await page.mouse.up()
    const after=await pose()
    assert(before&&after&&after!==before,id+' orbit failed')
    assert.equal(await pose(),after,id+' orbit changed after release')
    orbits.push(id)
    continue
   }
   const {svg}=sdk.generateDiagram(src,{format:'animated-svg'})
   assert(!svg.includes('<script'))
   await page.setContent(svg)
   const samples=Number(src.match(/cycle\((\d+)\)/)?.[1]||48)
   const phases=Array.from({length:2*samples+1},(_,i)=>i/(2*samples))
   const actual=await page.locator('svg').first().evaluate((root,phases)=>{
    root.pauseAnimations()
    const duration=root.querySelector('animate').getSimpleDuration()
    const nodes=[...root.querySelectorAll('circle[data-object]:not([data-handle]),use[data-object]')]
    return phases.map(t=>{
     root.setCurrentTime(t*duration)
     return nodes.flatMap(n=>{
      if(!n.getClientRects().length||+getComputedStyle(n).opacity===0)return []
      const xy=n.tagName==='circle'?[n.cx.animVal.value,n.cy.animVal.value]:[n.x.animVal.value,n.y.animVal.value]
      return [[n.dataset.object,...xy]]
     })
    })
   },phases)
   const sample=sdk.compileSampler(src)
   let checked=0
   for(const [i,t] of phases.entries()){
    const expected=marks(sample(t).svg)
    assert.equal(actual[i].length,expected.length,id+' at '+t)
    for(const [j,[name,x,y]] of expected.entries()){
     const [node,a,b]=actual[i][j]
     assert(name===node&&Math.hypot(x-a,y-b)<.04,id+' at '+t+' expected '+[name,x,y]+' got '+[node,a,b])
     checked++
    }
   }
   assert(checked>0,id+' no sampled marks')
   console.log(id,checked,'projected marks matched playback')
  }catch(e){
   failures.push([id,e.message.split('\n')[0]])
   console.error('Mismatch',failures.at(-1))
  }
  console.log(ids.length,'studies,',failures.length,'mismatches, camera gestures in',orbits)
  assert.deepEqual(errors,[])
  assert.deepEqual(failures,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
