'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const {generateDiagram,inspectDrawing}=require('../sdk')
const {read}=require('./language.cjs')
const assert=require('node:assert/strict')
function inspect(root){
 root.pauseAnimations()
 const duration=root.querySelector('animate')?.getSimpleDuration()
 if(!duration)return null
 const outer=root.getBoundingClientRect()
 const marks=[...root.querySelectorAll('use[data-object]')]
 const poses=new Map(),pairs=new Map(),clipped=new Set()
 for(let i=0;i<=48;i++){
  root.setCurrentTime(duration*i/48)
  const boxes=[]
  for(const n of marks){
   if(+getComputedStyle(n).opacity===0)continue
   const b=n.getBoundingClientRect()
   if(!b.width||!b.height)continue
   const key=n.dataset.object
   if(!poses.has(key))poses.set(key,new Set())
   poses.get(key).add([b.x.toFixed(1),b.y.toFixed(1)].join(','))
   if(Math.min(b.left-outer.left,outer.right-b.right,b.top-outer.top,outer.bottom-b.bottom)<-.1)clipped.add(key)
   for(const [other,r] of boxes){
    const dx=Math.min(r.right,b.right)-Math.max(r.left,b.left)
    const dy=Math.min(r.bottom,b.bottom)-Math.max(r.top,b.top)
    if(dx>.5&&dy>.5){
     const pair=other+' / '+key
     if(!pairs.has(pair))pairs.set(pair,new Set())
     pairs.get(pair).add(i)
    }
   }
   boxes.push([key,b])
  }
 }
 const fixed=[],moving=[]
 for(const [names,samples] of pairs){
  const persistent=samples.size===49
  const stable=names.split(' / ').every(name=>poses.get(name).size===1)
  const category=stable||persistent?fixed:moving
  category.push([names,samples.size])
 }
 return {marks:poses.size,clipped:[...clipped],fixed,moving}
}
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:375,height:480}})
  const ids=process.argv.slice(2)
  let count=0,total=0
  const issues=[]
  for(const {id,folder} of require('./sources.json')){
   if(ids.length&&!ids.includes(id))continue
   const src=read(id,folder)
   const {family,motion}=inspectDrawing(src,{details:true})
   if(family!=='model'||motion.camera&&!motion.variables.length&&!/orbitCamera\(|reveal\(|fade\(/.test(src))continue
   await page.setContent(generateDiagram(src,{format:'animated-svg'}).svg)
   const result=await page.locator('svg').first().evaluate(inspect)
   assert(result,id)
   count++
   total+=result.marks
   if(result.moving.length)console.log('Moving',id,JSON.stringify(result.moving))
   if(result.clipped.length||result.fixed.length)issues.push([id,result.clipped,result.fixed])
  }
  console.log(count,'timelines',total,'local marks')
  assert.equal(count,ids.length||206)
  for(const issue of issues)console.log('Inspect',JSON.stringify(issue))
  assert.equal(issues.length,0)
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
