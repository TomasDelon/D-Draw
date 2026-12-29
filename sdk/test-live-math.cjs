'use strict'
const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
for(const base of ['A=drag(0,0);B=(1,1);segment(A,B);names()', 'graph();layer(A);layer(B);A->B("1")']){
 const source='liveMath()\n'+base
 const rev=sdk.createRevision(source,{format:'interactive-svg',theme:'dark'})
 assert.match(rev.artifact,/data-mathjax-label/)
 assert.equal(sdk.recoverRevision(sdk.shareRevision(rev.manifest,rev.artifact)).artifact,rev.artifact)
 assert.doesNotMatch(sdk.generateDiagram(base,{format:'interactive-svg'}).svg,/data-mathjax-label/)
}
assert.throws(()=>sdk.generateDiagram('liveMath();liveMath();A=(1,1)'),/once/)
