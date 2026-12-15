const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'./index.cjs')
const base='model();O=dot(0,0);P=dot(3,0);Q=dot(3,4);A=segment(O,P);B=segment(P,Q);C=segment(O,Q);show(A,B,C)'
const source=base+';derive(A:a^2,+,B:b^2,=,C:c^2);derive(C:c^2,-,A:a^2,=,B:b^2)'
module.exports=source
if(require.main===module){
 for(const [phase,index] of [[0,0],[.24,0],[.25,1],[.5,1],[.75,0],[.76,0],[1,0]]){
  const {svg,observations}=sdk.sampleDrawing(source,phase)
  assert.equal(observations.derivation.index,index)
  assert.match(svg,new RegExp('data-equation="'+index+'"'))
  assert.match(svg,/data-term="A"/)
  assert.equal(observations.derivation.terms[0].object,index?'C':'A')
 }
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const r=sdk.createRevision(source,{format})
  assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source)
  if(format==='static-svg')assert.doesNotMatch(r.artifact,/data-equation="0"/)
  if(format==='animated-svg'){
   assert.doesNotMatch(r.artifact,/<script/)
   assert.match(r.artifact,/repeatCount="indefinite"/)
  }
 }
 for(const bad of ['derive(M:a,=,A:a)','derive(A:,=,C:c)','derive(O:x,=,C:c)','derive(A:a,<script>,C:c)'])
  assert.throws(()=>sdk.createRevision(base+';'+bad,{format:'static-svg'}),/term|equation|derive/i)
 const sum=base.replace('segment','vector').replace('segment(P','vector(P').replace('segment(O,Q)','vector(O,Q)')+';derive(A:u,+,B:v,=,C:w);derive(C:w,-,B:v,=,A:u)'
 assert.deepEqual(sdk.sampleDrawing(sum,.5).observations.derivation.terms.map(t=>t.object),['C',null,'B',null,'A'])
 console.log('Reversible derivation stages, links, validation and portable source passed')
}
if(require.main===module){
 const guide=require('node:fs').readFileSync(require('node:path').join(process.env.DDRAW_SDK||__dirname,'skills/math-diagrams/references/model.md'),'utf8')
 const example=guide.split('## Linking an equation')[1].split('```text\n')[1].split('\n```')[0]
 const {objects}=sdk.sampleDrawing(example,.5).observations
 const length=o=>o.lines[0][1][0]-o.lines[0][0][0]
 assert.equal(length(objects.W)-length(objects.U),length(objects.V))
}
