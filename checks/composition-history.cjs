const old=require(process.env.DDRAW_REFERENCE)
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const examples=require(process.env.DDRAW_REFERENCE+'/examples/verification/composition.json')
let count=0
for(const [name,input] of Object.entries(examples))for(const format of ['interactive-svg','animated-svg','static-svg']){
 let r
 try{r=old.createRevision(input,{format,theme:'dark'})}catch{continue}
 try{
  if(sdk.rebuildRevision(r.manifest).artifact!==r.artifact)throw Error('Artifact mismatch')
  count++
 }catch(e){console.error(name,format,e.message);process.exitCode=1}
}
require('node:assert/strict').equal(count,Object.hasOwn(examples,'Glass')?39:35)
console.log(count,'historical revisions matched')
