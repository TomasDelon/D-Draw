'use strict'
const assert=require('node:assert/strict'),sdk=require('./index.cjs')
const source='model();k=steps(1,0,2);P=dot(k,0);show(P,symbolTag(P,k,0,.4,lessSign,equalSign,moreSign));handle(P)'
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=sdk.createRevision(source,{format})
 const glyphs=require('./mark-tex.cjs')
 for(const symbol of format==='static-svg'?['equalSign']:['lessSign','equalSign','moreSign'])assert(r.artifact.includes(glyphs[symbol][3]),format+' '+symbol)
 assert.equal(sdk.rebuildRevision(r.manifest).artifact,r.artifact)
}
