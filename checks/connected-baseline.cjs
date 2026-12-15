const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const crypto=require('node:crypto')
const current=require(process.env.DDRAW_SDK||'../sdk')
const previous=require(path.resolve(process.argv[2],'index.cjs'))
const sources=require('../sdk/examples/verification/networks.json')
const out='output/dd/reference'
fs.mkdirSync(out,{recursive:true})
const manifest=[]
for(const [id,source] of Object.entries(sources))for(const theme of ['dark','light']){
 const record={id,source,theme,cssWidths:[365,800],pair:[]}
 for(const [name,engine] of [['original',previous],['regenerated',current]]){
  const r=engine.createRevision(source,{theme,format:'static-svg'})
  const svg=engine.shareRevision(r.manifest,r.artifact)
  const file=id+'-'+theme+'-'+name+'.svg'
  fs.writeFileSync(out+'/'+file,svg)
  assert.equal(engine.recoverRevision(svg).manifest.source.input,source)
  record.pair.push({file,sha256:crypto.createHash('sha256').update(svg).digest('hex')})
 }
 manifest.push(record)
}
assert.equal(manifest.length,16)
fs.writeFileSync(out+'/baseline.json',JSON.stringify(manifest,null,2))
console.log('16 light/dark reference pairs saved at two intended widths')
