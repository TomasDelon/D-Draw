const test=require('node:test'),assert=require('node:assert/strict'),sdk=require('./index.cjs')
const sample=(s,t=0)=>sdk.sampleDrawing('model();'+s,t).observations.objects
test('oblique frames recover a vector in either basis',()=>{
 for(const basis of ['2,1,1,3','1,-1,2,1']){
  const {C}=sample('M=matrix('+basis+');P=dot(4,-2);C=resolve(M,P);show(C,P)')
  assert.ok(C.residual<1e-12)
  assert.ok(Math.abs(C.lines[0][1][1]+C.lines[1][1][1]+2)<1e-10)
 }
 assert.throws(()=>sample('M=matrix(1,2,2,4);P=dot(1,0);C=resolve(M,P);show(C)'),/singular/i)
})
test('real axes and stability preserve multiplicity and complex pairs',()=>{
 for(const [a,count,type] of [['1,0,0,-1',2,'saddle'],['0,-1,1,0',0,'center'],['-2,1,0,-2',1,'sink'],['2,0,0,2',0,'source'],['-1,2,-2,-1',0,'sink']]){
  const {E}=sample('M=matrix('+a+');E=eigensystem(M);show(E)')
  assert.equal(E.stability,type)
  assert.equal(E.lines.length,count)
  assert.equal(E.fullPlane,a==='2,0,0,2')
 }
})
test('ellipsoid axes recompose singular maps and spatial rotations',()=>{
 for(const a of ['1,2,2,4','2,0,0,2','1,0,0,0,0,-1,0,1,0']){
  const {D}=sample('M=matrix('+a+');D=decomposition(M);show(D)')
  assert.ok(D.residual<1e-9)
  assert.equal(D.rank,a.startsWith('1,2')?1:D.U.length)
 }
})
test('Bayes update and mass conservation over 100 steps',()=>{
 const s='P=mass(.25,.75);Q=condition(P,.9,.1);T=matrix(.8,.2,.1,.9);R=markov(Q,T,100);show(P,Q,R)'
 const {Q,R}=sample(s)
 assert.ok(Math.abs(Q.mass[0]-.75)<1e-14)
 assert.ok(Math.abs(R.mass[0]-1/3)<1e-12)
 assert.ok(R.history.every(row=>Math.abs(row[0]+row[1]-1)<1e-12))
 assert.throws(()=>sample(s.replace('.8,.2','.9,.2')),/stochastic/)
 assert.throws(()=>sample(s.replace('.9,.1','0,0')),/zero/)
 assert.throws(()=>sample(s.replace('.25,.75','.25,.25')),/sum/)
})
test('integer driver emits discrete Markov steps without interpolated distributions',()=>{
 const s='model();k=steps(1,0,4,8);P=mass(1,0);T=matrix(.8,.2,.1,.9);R=markov(P,T,k);show(R)'
 const frame=sdk.compileSampler(s)
 for(const [t,i] of [[0,0],[.12,0],[.125,1],[.5,4],[.875,1],[1,0]]){
  assert.equal(frame(t).observations.objects.R.history.length,i+1)
 }
 const r=sdk.createRevision(s,{format:'animated-svg'})
 assert.match(r.artifact,/calcMode="discrete"/)
 assert.doesNotMatch(r.artifact,/<script/)
 assert.throws(()=>sdk.sampleDrawing(s.replace('0,4,8','0,4.2,8'),0),/integer/)
})
