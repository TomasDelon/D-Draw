const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'./index.cjs')
const dfa=require('./examples/verification/connected.json').dfa
const nfa='graph();layer(A);layer(B);initial(A);final(B);A->B("x");alphabet("xy");nfa("xy")'
const prefix='describe("Parity","E means an even number of ones.","Left and right step through symbols.");'
module.exports={prefix,dfa,nfa}
if(require.main===module){
 for(const source of [dfa,nfa,require('./test-derivation.cjs'),'cut(sphere(5),3).linked','O=(0,0);P=on(O,3,0);segment(O,P);spin(P)','pendulum(65,1,.4,4,.04,9.81,1)']){
  for(const format of ['static-svg','animated-svg','interactive-svg']){
   const s='describe("Illustration","Relationship < 5 & > 1","Controls");'+source
   const r=sdk.createRevision(s,{format})
   assert.ok(r.artifact.includes('aria-label="Illustration"'))
   assert.ok(r.artifact.includes('Relationship &lt; 5 &amp; &gt; 1'))
   assert.equal(r.artifact.includes('Controls</desc>'),format==='interactive-svg')
   assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,s)
   if(format!=='interactive-svg')assert.ok(!r.artifact.includes('<script'))
  }
 }
 for(const s of ['describe("")','describe("X","")','describe("X");describe("X")','describe("a","b","c","d")','describe("\\u0000")']){
  assert.throws(()=>sdk.generateDiagram(s+';sphere(1)',{format:'static-svg'}),/describ/i)
 }
 const safe=sdk.generateDiagram('describe("Test","</desc><script>alert(1)</script>");sphere(1)',{format:'static-svg'}).svg
 assert.ok(!safe.includes('<script'))
 console.log('Six drawing families, three formats, descriptions, recovery and invalid inputs passed')
}
