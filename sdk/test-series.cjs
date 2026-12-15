const sdk=require('./index.cjs'),test=require('node:test'),assert=require('node:assert/strict')
const sample=s=>sdk.sampleDrawing('model();'+s,0).observations.objects
test('Taylor polynomial preserves value and derivative at distinct centers',()=>{
 for(const a of [-1,0,.75,Math.PI/2]){
  const {P,D}=sample('F=plot(sin(x),-2,2);T=taylor(F,'+a+',3);P=at(T,'+a+');S=derivative(T);D=at(S,'+a+');show(F,T,P)')
  assert.ok(Math.abs(P.points[0][1]-Math.sin(a))<1e-10)
  assert.ok(Math.abs(D.points[0][1]-Math.cos(a))<1e-10)
 }
 assert.throws(()=>sample('F=plot(1/x,-1,1);T=taylor(F,0,2);show(T)'),/finite|undefined/i)
})
test('sampled maximum and RMS error track a geometric series',()=>{
 const {E}=sample('S=partials(x^n,0,6,0,.5,128);E=errors(S,1/(1-x));show(S);panel(E)')
 for(const [i,p] of E.lines[0].entries()){
  assert.ok(Math.abs(p[1]-2**(-i))<1e-12)
  assert.ok(E.rms[i]>0&&E.rms[i]<=p[1])
 }
 assert.throws(()=>sample('S=partials(x^n,0,6,0,1,128);E=errors(S,1/(1-x));show(E)'),/finite/)
})
test('contour orientation reverses the estimate and preserves enclosed residue',()=>{
 for(const direction of [1,-1]){
  const {I}=sample('I=contour(1/z,0,0,2,128,'+direction+');show(I)')
  assert.ok(Math.abs(I.estimate[1]-direction*2*Math.PI)<1e-10)
  assert.ok(Math.abs(I.residue[0]-1)<1e-10)
 }
 assert.throws(()=>sample('I=contour(1/z,0,0,2,128,0);show(I)'),/orientation/)
})
