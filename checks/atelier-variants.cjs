'use strict'
const assert=require('node:assert/strict')
const sdk=require('../sdk')
const {additions}=require('../gallery/atelier.cjs')
const {vary}=require('../sdk/example-variant.cjs')
const fs=require('node:fs')
const output=process.argv[2]
const entries=additions(),failures=[]
if(output)fs.mkdirSync(output,{recursive:true})
const observations={}
for(const {id,source,variant} of entries){
 try{
  assert.ok(variant)
  const next=vary(id,source)
  assert.equal(next.split('\n').length,source.split('\n').length)
  assert.equal(next.slice(variant.at,variant.at+variant.to.length),variant.to)
  const {artifact,manifest}=sdk.createRevision(next,{theme:'dark',format:'interactive-svg'})
  const result=sdk.recoverRevision(sdk.shareRevision(manifest,artifact))
  assert.equal(result.manifest.source.input,next)
  const graph=source.startsWith('graph(')
  const run=s=>graph?sdk.compileMachine(s)():sdk.compileProgram(s)()
  const a=run(source),b=run(next)
  observations[id]=graph?[a.accepted,b.accepted]:[a,b]
  if(JSON.stringify(a)===JSON.stringify(b)){
   const fn=[source,next].map(s=>sdk.compileSampler(s))
   assert.ok([.12,.52,.86].some(p=>fn[0](p).svg!==fn[1](p).svg),'no visible response')
  }
  if(output){
   fs.writeFileSync(output+'/'+id+'.dd',next+'\n')
   fs.writeFileSync(output+'/'+id+'.svg',artifact)
  }
 }catch(e){failures.push([id,e.message.slice(0,144)])}
}
if(output)fs.writeFileSync(output+'/observations.json',JSON.stringify(observations,null,2))
assert.deepEqual(failures,[])
console.log(entries.length+' editable variations, checked for execution or visual changes')
