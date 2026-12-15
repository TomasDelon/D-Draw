const test=require('node:test'),assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const sample=s=>sdk.sampleDrawing('model();'+s,0).observations.objects
test('circulation reverses and converges on a circle, flux matches the boundary orientation',()=>{
 let err=1
 for(const n of [6,12,24]){
  const {A,B}=sample('box(-2,2,-2,2,-1,1,'+n+');C=curve(cos(t),sin(t),0,0,2*pi);A=lineIntegral(C,-y,x,0,1);B=lineIntegral(C,-y,x,0,-1);show(C,A)')
  assert.equal(A.value,-B.value)
  assert.ok(Math.abs(A.value-2*Math.PI)<err)
  err=Math.abs(A.value-2*Math.PI)
  assert.ok(A.lines[0][1][1]>A.lines[0][0][1])
  assert.ok(B.lines[0][1][1]<B.lines[0][0][1])
 }
 const {A,B}=sample('G=graph(2*x-y,-1,1);A=flux(G,1,0,1,1);B=flux(G,1,0,1,-1);show(G,A)')
 assert.ok(Math.abs(A.value+4)<1e-10)
 assert.equal(A.value,-B.value)
 assert.ok(A.lines[0][1][2]>A.lines[0][0][2])
 assert.ok(B.lines[0][1][2]<B.lines[0][0][2])
})
test('undefined samples, orientations and non-surface inputs fail explicitly',()=>{
 const s='A=dot(-1,0);B=dot(1,0);L=segment(A,B);I=lineIntegral(L,1/x,0,0,1);show(L,I)'
 assert.throws(()=>sample(s),/Undefined/)
 assert.throws(()=>sample(s.replace('lineIntegral','flux')),/mesh/)
 assert.throws(()=>sample(s.replace(',0,1)',',0,2)')),/orientation/)
})
test('every projected tangent has an arrowhead even without a supporting surface',()=>{
 const source='model();C=curve(cos(t),sin(t),0,0,2*pi);A=lineIntegral(C,-y,x,0,1);show(C,A)'
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const svg=sdk.createRevision(source,{format,theme:'dark'}).artifact.split('<script')[0]
  assert.equal((svg.match(/<path[^>]+d="M[^"]+Z"/g)||[]).length,8,format)
 }
})
