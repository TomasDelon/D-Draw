const test=require('node:test'),assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const sample=s=>sdk.sampleDrawing('model();'+s,0).observations.objects
test('RK4 error traces converge against an independent oscillator solution',()=>{
 let err=Infinity
 for(const n of [8,16,32]){
  const {S,E}=sample('S=solve(y,-x,0,1,0,0,0,2*pi,'+n+');E=errorTrace(S,x,cos(t));show(E)')
  assert.equal(E.lines[0].length,n+1)
  for(const [i,[t,y]] of E.lines[0].entries())assert.equal(y,S.points[i][0]-Math.cos(t))
  assert.ok(E.maxAbs<err/10)
  err=E.maxAbs
 }
})
test('Dirichlet boundary data are fixed while spatial error drops quadratically',()=>{
 let previous=Infinity
 for(const n of [8,16,32]){
  const {B}=sample('B=boundary(-pi^2*sin(pi*x),0,1,2,3,'+n+');show(B)')
  const p=B.lines[0]
  assert.deepEqual(p[0],[0,2,0])
  assert.deepEqual(p.at(-1),[1,3,0])
  const err=Math.abs(p[n/2][1]-3.5)
  assert.ok(err<previous/3.9)
  previous=err
 }
})
test('heat and wave reject unstable step counts and preserve prescribed boundaries',()=>{
 for(const op of ['heat','wave']){
  const source=op+'(x^2+y,1,1,1,9'
  assert.throws(()=>sample('S='+source+',1);show(S)'),/unstable/i)
  const {S}=sample('S='+source+');show(S)')
  assert.ok(S.stability.ratio<=S.stability.limit+1e-12)
  for(const p of S.faces.flat())if(Math.max(Math.abs(p[0]),Math.abs(p[1]))===1)assert.equal(p[2],p[0]**2+p[1])
 }
})
test('discarded transients leave a fixed point and a two-cycle in distinct parameter columns',()=>{
 const {B}=sample('B=bifurcation(r*x*(1-x),2.5,3.2,.22,200,8,1);show(B)')
 const rows=B.points.map(p=>p[1])
 assert.equal(rows.length,16)
 assert.ok(rows.slice(0,8).every(v=>Math.abs(v-.6)<1e-10))
 assert.ok(Math.abs(rows[9]-rows[8])>.2)
 assert.ok(rows.slice(10).every((v,i)=>Math.abs(v-rows[8+i])<1e-10))
})
