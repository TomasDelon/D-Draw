'use strict'
const assert=require('node:assert/strict')
const sdk=require('../../sdk')
const {conventions,series}=require('./series.cjs'),measure=require('../../sdk/typeset.cjs')
const atlas=require('./atlas.cjs')
let tested=0,total=0,max=0
for(const n of conventions){
 const credentials=series(n,measure)
 for(let id=1;id<=120;id++){
  const initial=atlas(id,0,n,measure,credentials)
  if(initial.count===1)continue
  total++
  const compiled=sdk.generateDiagram(initial.source,{format:'interactive-svg'})
  assert.match(compiled.svg.match(/data-(control|action)=/)?.[0]||'',/data-/,id+' requires standalone interaction')
  if(!initial.source.includes('scenario=choice('))continue
  const run=sdk.compileProgram(initial.source)
  for(let i=0;i<initial.count;i++){
   const {source}=atlas(id,i,n,measure,credentials)
   assert.equal(source,initial.source.replace('scenario=choice(0,','scenario=choice('+i+','))
   assert.deepEqual(run(0,{scenario:i}),sdk.compileProgram(atlas.preset(id,i,n,measure,credentials).source)(),id+' case '+i)
   max=Math.max(max,source.length)
   tested++
  }
  assert.throws(()=>run(0,{scenario:initial.count}))
  if(n===conventions[0]){
   const revision=sdk.createRevision(initial.source,{format:'interactive-svg'})
   assert.equal(sdk.recoverRevision(sdk.shareRevision(revision.manifest,revision.artifact)).artifact,revision.artifact)
  }
 }
}
assert.equal(total,116*3)
assert.equal(tested,283*3)
console.log({total,tested,max})
