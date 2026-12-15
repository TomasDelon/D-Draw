const assert=require('node:assert/strict')
const reference=process.env.DDRAW_REFERENCE||'../output/spatial/build/package'
const old=require(reference)
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const examples={...require(reference+'/examples/verification/spatial-tools.json'),...require(reference+'/examples/verification/frontier.json')}
let count=0
for(const [name,input] of Object.entries(examples))for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=old.createRevision(input,{format,theme:'dark'})
 try{
  assert.ok(sdk.rebuildRevision(r.manifest).artifact===r.artifact,format)
  count++
 }catch(e){console.error(name,format,e.message.slice(0,100));process.exitCode=1}
}
assert.equal(count,60)
console.log(count,'spatial and frontier revisions rebuilt byte for byte')
