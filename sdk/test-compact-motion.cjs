const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const source='model();u=parameter(3,1,7);B=beam(8,0,6,u,7);V=shear(B);M=bending(B);show(B);panel(V);panel(M)'
module.exports=source
if(require.main===module){
 const full=sdk.createRevision(source,{format:'animated-svg'})
 const small=sdk.createRevision(source,{format:'animated-svg',compress:true})
 assert.ok(small.artifact.length<full.artifact.length*.85)
 assert.doesNotMatch(small.artifact,/<script/)
 const portable=sdk.shareRevision(small.manifest,small.artifact)
 assert.equal(sdk.recoverRevision(portable).artifact,small.artifact)
 assert.equal(sdk.rebuildRevision(full.manifest).artifact,full.artifact)
 assert.throws(()=>sdk.createRevision(source,{format:'interactive-svg',compress:true}),/script compression/)
 console.log(full.artifact.length,small.artifact.length)
}
