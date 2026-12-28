'use strict'
// Exercise the sources that actually ship, without another hand-picked list.
// Usage after npm run build:studio in sdk: node checks/atelier-delivery.cjs --browser
const sdk=require('../sdk')
const {additions}=require('../gallery/atelier.cjs')
const assert=require('node:assert/strict')
const files=additions(),failures=[]
const measure=async()=>{
 const total={}
 for(const {id,source} of files){
  for(const format of ['static-svg','interactive-svg','animated-svg']){
   try{
    const options={format,theme:'dark'}
    const revision=sdk.createRevision(source,options)
    const {manifest,artifact}=revision
    assert.ok(!/\b(?:NaN|Infinity)\b/.test(artifact))
    if(format!=='interactive-svg')assert.ok(!artifact.includes('<script'))
    const restored=sdk.recoverRevision(sdk.shareRevision(manifest,artifact))
    assert.equal(restored.manifest.source.input,source)
    assert.ok(sdk.rebuildRevision(restored.manifest).artifact===artifact)
    const bytes=Buffer.byteLength(artifact)
    const entry=total[format]??={checked:0,bytes:0,max:0}
    entry.bytes+=bytes;entry.checked++
    if(entry.max<bytes)Object.assign(entry,{max:bytes,largest:id})
   }catch(e){failures.push({id,format,msg:e.message.slice(0,200)})}
  }
 }
 console.log(total)
}
async function portable(name){
 const engine=require('../sdk/node_modules/playwright')[name]
 const b=await engine.launch()
 try{
  const p=await b.newPage({reducedMotion:'reduce'})
  await p.route(/^https?:/,route=>route.abort())
  p.on('pageerror',e=>failures.push({name,error:e.message}))
  await p.goto(require('node:url').pathToFileURL(__dirname+'/../sdk/output/studio/index.html').href)
  let checked=0
  for(const {id,source} of files){
   try{
    const a=await p.evaluate(async source=>{
     const {portable,options}=await dd.compile(source,'interactive-svg','dark')
     return {portable,options}
    },source)
    const {artifact,manifest}=sdk.createRevision(source,a.options)
    const expected=sdk.shareRevision(manifest,artifact)
    if(expected!==a.portable){
     const x=artifact,y=sdk.recoverRevision(a.portable).artifact
     let j=0
     while(j<x.length&&x[j]===y[j])j++
     throw Error('different portable SVG at '+j+' '+x.slice(j-18,j+45)+' vs '+y.slice(j-18,j+45))
    }
    checked++
   }catch(e){failures.push({id,name,msg:e.message.slice(0,200)})}
  }
  console.log({name,checked})
 }finally{await b.close()}
}
;(async()=>{
 if(!process.argv.includes('--only-browser'))await measure()
 if(process.argv.includes('--browser')||process.argv.includes('--only-browser')){
  for(const name of (process.env.ENGINES||'chromium,firefox,webkit').split(','))await portable(name)
 }
 assert.deepEqual(failures,[])
})()
