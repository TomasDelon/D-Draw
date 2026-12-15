const fs=require('node:fs'),sdk=require(process.env.DDRAW_SDK||'./index.cjs')
const assert=require('node:assert/strict')
let count=0
for(const name of ['process','spaces','fields','model-surface','model-analysis','model-signals','model-transport']){
 const doc=fs.readFileSync((process.env.DDRAW_SDK||__dirname)+'/skills/math-diagrams/references/'+name+'.md','utf8')
 for(const [,text] of doc.matchAll(/```\w*\n([\s\S]*?)```/g)){
  for(const s of text.trim().split(/\n(?=model\(\))/)){
   if(!s.startsWith('model()'))continue
   const r=sdk.createRevision(s,{format:'interactive-svg'})
   assert.match(r.artifact,/<(?:path|circle) /)
   assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,s)
   count++
  }
 }
}
assert.ok(count>=37,count)
console.log(count,'guide examples verified')
