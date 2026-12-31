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

// An uncompressed, portable revision from before the live label fix. Source
// edits must get the new player while the saved SVG remains reproducible.
const previous={
 schemaVersion:1,sdkVersion:'1.3.1',parentRevisionId:null,
 source:{input:'liveMath();C=drag(0,0);names()',options:{compress:false,format:'interactive-svg',theme:'dark',mode:'compiled'}},
 sourceSha256:'deefc480ab9d986f4e8f377a590afbdec02dee708fbe97268aa6b9547a021588',
 artifact:{id:'drawing',format:'interactive-svg',theme:'dark',profileHash:'defca093a0e2992e615acb10f3cecc8c3c0cafe8b6f133f9326bcab7cb60d0fd',bytes:74350,sha256:'3670235e0ba68ef05df90d8d2378f02640944705a05769ee778d8b9ccb744beb'},
 revisionId:'4e8b8837ec1045fd20a7e363b192ed66b1c4822ddf31ef36fbdf2b928c8547d1'
}
const saved=sdk.rebuildRevision(previous)
assert.deepEqual(saved.manifest,previous)
assert.equal(sdk.recoverRevision(sdk.shareRevision(previous,saved.artifact)).artifact,saved.artifact)
const edited=sdk.reviseRevision(previous,[{op:'replace',path:'/input',value:'liveMath();C=drag(1,0);names()'}])
assert.equal(edited.manifest.parentRevisionId,previous.revisionId)
assert.equal(edited.artifact,sdk.generateDiagram(edited.manifest.source.input,previous.source.options).svg)
