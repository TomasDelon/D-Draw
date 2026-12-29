'use strict'
// Replay the frozen sources. js-tiktoken is an optional measurement dependency.
const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const encoder=require('js-tiktoken').getEncoding('o200k_base')
const size=text=>encoder.encode(text).length
const results=[]
for(const author of ['transfer','luna']){
 const sources=require('./author-results/'+author+'.json')
 for(const [i,pair] of sources.entries()){
  for(const phase of ['first','edit']){
   const source=pair[phase],format=[3,5].includes(i)?'static-svg':'interactive-svg'
   const times=[]
   for(let j=0;j<5;j++){
    const start=performance.now()
    const {manifest,artifact}=sdk.createRevision(source,{format})
    times.push(performance.now()-start)
    assert.equal(sdk.recoverRevision(sdk.shareRevision(manifest,artifact)).manifest.source.input,source)
   }
   results.push({author:author==='transfer'?'Terra':'Luna',brief:i+1,phase,tokens:size(source),firstMs:+times[0].toFixed(2),medianMs:+times.sort((a,b)=>a-b)[2].toFixed(2)})
  }
 }
}
console.log(JSON.stringify(results,null,2))
