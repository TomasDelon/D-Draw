const sdk=require('./index.cjs')
const assert=require('node:assert/strict'),test=require('node:test')
const sample=(s,t=0)=>sdk.sampleDrawing('model();'+s,t)
test('a piecewise jump has explicit left and right endpoint membership in every export',()=>{
 const source='u=parameter(1,.5,2);F=pieces(x,-2,0,co,x+u,0,2,cc);show(F)'
 const {observations:{objects:{F}}}=sample(source,.25)
 assert.equal(F.lines.length,2)
 assert.deepEqual(F.points,[[ -2,-2,0],[0,0,0],[0,1.25,0],[2,3.25,0]])
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const r=sdk.createRevision('model();'+source,{format})
  assert.equal((r.artifact.match(/data-endpoint="open"/g)||[]).length,1)
  assert.equal((r.artifact.match(/data-endpoint="closed"/g)||[]).length,3)
  assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,'model();'+source)
 }
 assert.throws(()=>sample(source.replace('co,','cc,')),/overlap/)
})
test('a changing polynomial limit band bounds every interior point at all phases',()=>{
 const s='e1=parameter(.5,.1,1);F=plot(x^3-x,-2,2);B=limitBand(F,1,e1);show(F,B)'
 let previous=0
 for(let i=0;i<=10;i++){
  const {B}=sample(s,i/20).observations.objects
  assert.ok(B.delta>previous&&B.delta<=1)
  assert.ok(B.bound*B.delta<=B.epsilon)
  for(let j=-100;j<=100;j++){
   const x=1+B.delta*j/100
   assert.ok(Math.abs(x**3-x)<B.epsilon)
  }
  previous=B.delta
 }
 assert.throws(()=>sample(s.replace('x^3-x','sin(x)')),/polynomial/i)
 assert.throws(()=>sample(s.replace('F,1,e1','F,2,e1')),/interior/)
})
test('real square-root sheets retain nodes, cusps, isolated points and holes after edits',()=>{
 for(const a of [1,2]){
  const R=sample('R=radical(-3,3,1,-'+a+',0,0);show(R)').observations.objects.R
  assert.equal(R.lines.length,4)
  assert.deepEqual(R.singularities,[{x:0,multiplicity:2,kind:'node'}])
  for(const [x,y] of R.lines.flat())assert.ok(x>=-a&&Math.abs(y*y-(x+a)*x*x)<1e-10)
 }
 const cusp=sample('R=radical(-2,2,1,0,0,0);show(R)').observations.objects.R
 assert.equal(cusp.singularities[0].kind,'cusp')
 assert.ok(cusp.lines.flat().every(p=>p[0]>=0))
 const isolated=sample('R=radical(-2,2,-1,0,0);show(R)').observations.objects.R
 assert.equal(isolated.singularities[0].kind,'isolated')
 assert.deepEqual(isolated.points,[[0,0,0]])
})
test('a projective horizon splits segments and preserves excluded homogeneous points',()=>{
 const s='A=dot(-2,1);B=dot(2,1);O=dot(0,1);L=segment(A,B);H=matrix(0,0,1,0,1,0,1,0,0);D=projective(H,L,3);P=projective(H,O,3);show(D,A,B)'
 const {D,P}=sample(s).observations.objects
 assert.equal(D.lines.length,2)
 assert.equal(P.excluded.length,1)
 assert.equal(P.points.length,0)
 for(const line of D.lines){
  assert.ok(line.every(([x,y])=>Math.abs(x-y)<1e-10&&Math.abs(x)<=3.00001))
  assert.ok(line[0][0]*line.at(-1)[0]>0)
 }
 assert.throws(()=>sample(s.replace('1,0,0);D','0,0,0);D')),/singular/i)
})
test('signed fills split on zeroes and gaps and reverse orientation separately from unsigned area',()=>{
 const s='F=plot(x,-2,2);A=area(F,-1,2);B=area(F,2,-1);show(A,F)'
 const {A,B}=sample(s).observations.objects
 assert.equal(A.signedArea,1.5)
 assert.equal(A.area,2.5)
 assert.equal(B.area,A.area)
 assert.equal(B.signedArea,-A.signedArea)
 assert.equal(A.faces.length,2)
 const {G}=sample('F=pieces(x,-2,-1,co,x,1,2,oc);G=area(F,2,-2);show(G,F)').observations.objects
 assert.equal(G.complete,false)
 assert.deepEqual(G.gaps,[[-1,1]])
 assert.equal(G.faces.length,2)
 assert.equal(G.area,3)
 assert.equal(G.signedArea,0)
 const pole=sample('F=plot(1/(x-.125),-1,1);P=area(F,-1,1);show(P,F)').observations.objects.P
 assert.equal(pole.complete,false)
 assert.ok(pole.faces.every(f=>f.every(([x])=>x<.125)||f.every(([x])=>x>.125)))
})

test('obtuse and acute configurations preserve the altitude and circumradius',()=>{
 const s='A=(0,0);B=(4,0);C=drag(-2,3,-4,6,1,6);H=altitude(C,A,B).extend;M=mid(A,B);O=circum(A,B,C);triangle(A,B,C);move(C,6,3)'
 for(let i=0;i<=32;i++){
  const {A,B,C,H,O,M}=sdk.sampleDrawing(s,i/32).observations.points
  const d=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
  assert.ok(Math.abs(C[0]-H[0])<1e-10&&Math.abs(H[1])<1e-10)
  assert.ok(Math.abs(d(A,M)-d(B,M))<1e-10)
  assert.ok(Math.abs(d(O,A)-d(O,C))<1e-9&&Math.abs(d(O,B)-d(O,C))<1e-9)
  if(i===0)assert.ok(H[0]<A[0])
  if(i===16)assert.ok(H[0]>B[0])
 }
})
test('rank collapse, differential sections and the square root lift agree with analytic values',()=>{
 for(let i=0;i<=32;i++){
  const phase=i/32
  const read=s=>sdk.sampleDrawing(s,phase).observations
  const m=read('linearMap(1,0,0,cos(2*pi*t),.5,.75)')
  assert.ok(Math.abs(m.signedArea-Math.cos(2*Math.PI*phase))<1e-10)
  if(i===8||i===24){
   assert.deepEqual(m.collapse,[[-1,0],[1,0]])
   assert.equal(m.inverse,'nonunique')
  }
  const o=read('tangentPlane((x^2-y^2)/2,-2,2,-2,2,1,1,45)')
  const {u,v,gradient,direction:[x,y],normal:n}=o
  assert.ok(Math.hypot(gradient[0]-u,gradient[1]+v)<1e-6)
  assert.ok(Math.abs(o.directionalSlope-u*x+v*y)<1e-6)
  assert.ok(Math.abs(n[0]+u*n[2])+Math.abs(n[1]-v*n[2])<1e-6)
  for(const sign of [-1,1]){
   const w=read('complexMap(sqrt,1,0,'+sign+',pi,continuation)')
   assert.ok(Math.hypot(w.image[0]-Math.cos(phase*Math.PI),w.image[1]-sign*Math.sin(phase*Math.PI))<1e-7)
   assert.equal(w.loopCloses,false)
  }
 }
})
test('complex grids never bridge sampled pole rays or principal branch cuts',()=>{
 for(const expression of ['1/z','sqrt(z)','log(z)']){
  const {G}=sample('G=map('+expression+',1,3);show(G)').observations.objects
  assert.ok(G.lines.length>6)
  for(const path of G.lines)for(let i=1;i<path.length;i++){
   const [x,y]=path[i-1],[u,v]=path[i]
   if(expression==='1/z')assert.ok(x*u+y*v>0)
   if(expression==='sqrt(z)')assert.ok(x>=-1e-12&&Math.abs(v-y)<.2)
   if(expression==='log(z)')assert.ok(Math.abs(v-y)<Math.PI)
  }
 }
})
test('at evaluates only the included branch, preserving holes, gaps and moving values',()=>{
 const at=(groups,x)=>sample('F=pieces('+groups+');P=at(F,'+x+');show(F,P)').observations.objects.P.points[0]
 const jump='x^2,-2,0,co,x+3,0,1,cc'
 assert.deepEqual(at(jump,0),[0,3,0])
 assert.deepEqual(at(jump,-.123),[-.123,.123**2,0])
 assert.deepEqual(at(jump.replace('co,x+3,0,1,cc','cc,x+3,0,1,oc'),0),[0,0,0])
 for(const [groups,x] of [[jump,2],[jump.replace('1,cc','1,oc'),0],[jump.replace('0,1,cc','.2,1,cc'),.1],['1/x,-1,1,cc',0]])
  assert.throws(()=>at(groups,x),/undefined/i)
 for(const phase of [0,.25,.5]){
  const o=sample('u=parameter(1,0,2);F=pieces(x,-1,0,co,x+u,0,1,cc);P=at(F,0);show(F,P)',phase).observations.objects
  assert.deepEqual(o.P.points[0],[0,phase*4,0])
 }
})
