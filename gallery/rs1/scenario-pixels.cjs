'use strict'
// Compare the actual live state after each transition to a fresh render of
// the original single-case source. Freeze only the playback clock.
const {chromium}=require('../../sdk/node_modules/playwright')
const sdk=require('../../sdk')
const {conventions,series}=require('./series.cjs'),measure=require('../../sdk/typeset.cjs')
const atlas=require('./atlas.cjs'),assert=require('node:assert/strict')
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const n=conventions[0],credentials=series(n,measure)
  let count=0
  for(let id=1;id<=120;id++){
   const row=atlas(id,0,n,measure,credentials)
   if(!row.source.includes('scenario=choice('))continue
   const svg=sdk.generateDiagram(row.source,{format:'interactive-svg',theme:'dark'}).svg
   const refs=Array.from({length:row.count},(_,i)=>sdk.generateDiagram(atlas.preset(id,i,n,measure,credentials).source,{format:'static-svg',theme:'dark'}).svg)
   const result=await page.evaluate(async({svg,refs})=>{
    const f=document.createElement('iframe')
    f.width=600;f.height=340
    const loaded=new Promise(r=>f.onload=r)
    f.srcdoc=svg;document.body.replaceChildren(f)
    await loaded
    const root=f.contentDocument.querySelector('svg')
    const action=root.querySelector('[data-action]')
    const ctx=Object.assign(document.createElement('canvas'),{width:600,height:340}).getContext('2d',{willReadFrequently:true})
    async function pixels(s){
     const img=new Image()
     img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s)
     await img.decode()
     ctx.clearRect(0,0,600,340);ctx.drawImage(img,0,0,600,340)
     return new Uint32Array(ctx.getImageData(0,0,600,340).data.buffer)
    }
    const result=[]
    for(let i=0;i<=refs.length;i++){
     if(i)action.dispatchEvent(new MouseEvent('click',{bubbles:true}))
     await new Promise(r=>f.contentWindow.requestAnimationFrame(()=>f.contentWindow.requestAnimationFrame(r)))
     const clone=root.cloneNode(true)
     clone.querySelectorAll('script').forEach(n=>n.remove())
     const live=await pixels(new XMLSerializer().serializeToString(clone)),baseline=await pixels(refs[i%refs.length])
     let diff=0
     for(let j=0;j<live.length;j++)if(live[j]!==baseline[j])diff++
     result.push(diff)
    }
    return result
   },{svg,refs})
   count+=result.length
   if(result.some(Boolean))errors.push({id,result})
  }
  console.log({count,errors:errors.length},JSON.stringify(errors.slice(0,18)))
  assert.equal(count,389)
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.message.slice(0,500));process.exitCode=1})
