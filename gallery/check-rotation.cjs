'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const {gzipSync}=require('node:zlib')
const {read}=require('./language.cjs')
const sdk=require('../sdk')
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  const src=read('meshing-gears')
  for(const theme of ['dark','light']){
   const exportSvg=s=>sdk.generateDiagram(s,{theme,format:'animated-svg'}).svg
   const svg=exportSvg(src),old=exportSvg(src.replace('cycle(288)','cycle()'))
   assert(svg.length<old.length/4&&gzipSync(svg).length<gzipSync(old).length)
   await page.setContent(svg)
   const result=await page.locator('svg').first().evaluate(root=>{
    root.pauseAnimations()
    const center=id=>{
     const node=root.querySelector('circle[data-object="'+id+'"]')
     return [node.cx.animVal.value,node.cy.animVal.value]
    }
    const paths=[...root.querySelectorAll('path:has(animateTransform)')].map(path=>{
     const key=path.dataset.object
     const points=Array.from({length:17},(_,j)=>path.getPointAtLength(j*path.getTotalLength()/17))
     return {key,path,points,pivot:center(key==='X'?'O':'P')}
    })
    let worst=0
    for(let i=0;i<=576;i++){
     root.setCurrentTime(6*i/576)
     for(const {key,path,points,pivot:[x,y]} of paths){
      const angle=(key==='X'?-2:1)*2*Math.PI*i/576
      const matrix=root.getScreenCTM().inverse().multiply(path.getScreenCTM())
      for(const p of points){
       const actual=p.matrixTransform(matrix)
       const u=p.x-x,v=p.y-y
       const dx=actual.x-x-u*Math.cos(angle)+v*Math.sin(angle)
       const dy=actual.y-y-u*Math.sin(angle)-v*Math.cos(angle)
       worst=Math.max(worst,Math.hypot(dx,dy))
      }
     }
    }
    return {keys:paths.map(p=>p.key),worst}
   })
   assert.deepEqual(result.keys,['X','Y'])
   assert(result.worst<.025,JSON.stringify(result))
   console.log(theme,'577 poses, maximum gear error',result.worst,'bytes',old.length,svg.length,'gzip',gzipSync(old).length,gzipSync(svg).length)
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
