const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const examples=require('./examples/verification/changing-scenes.json')
for(const [name,source] of Object.entries(examples)){
 const r=sdk.createRevision(source,{format:'animated-svg',theme:'dark'})
 const svg=r.artifact
 assert.doesNotMatch(svg,/<script/)
 assert.match(svg,/data-frame="[0-9]+"/)
 assert.ok(svg.includes('repeatCount="indefinite"'))
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,svg)).manifest.source.input,source)
 if(name==='distance')assert.match(svg,/>3<\/text>/)
}
