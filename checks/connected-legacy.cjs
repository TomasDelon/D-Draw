const sdk=require(process.env.DDRAW_SDK||'../sdk'),assert=require('node:assert/strict')
const prior=require(process.argv[2]+'/index.cjs')
const sources=require('../sdk/examples/verification/networks.json')
let n=0
for(const [name,input] of Object.entries(sources))for(const format of ['static-svg','interactive-svg','animated-svg']){
 const old=prior.createRevision(input,{format})
 try{
  assert.equal(sdk.rebuildRevision(old.manifest).artifact,old.artifact)
  n++
 }catch(err){console.error(name,format,err.message.slice(0,100));process.exitCode=1}
}
console.log(n,'historical network revisions rebuilt')
const pinned=require('./route-revisions.json')
for(const m of pinned){
 const r=sdk.rebuildRevision(m)
 assert.equal(r.manifest.revisionId,m.revisionId)
 assert.equal(sdk.verifyRevision(m,r.artifact).artifactVerified,true)
}
console.log(pinned.length,'pinned graph and wire revisions rebuilt')
