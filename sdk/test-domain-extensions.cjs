const test=require('node:test'),assert=require('node:assert/strict'),sdk=require('./index.cjs')
const sample=s=>sdk.sampleDrawing(s,0)
test('quantity conversion happens before point evaluation',()=>{
 const s='model();L=quantity(80,cm);D=quantity(1,m);W=total(L,D);P=coordinate(W,L,cm);show(P)'
 assert.deepEqual(sample(s).observations.objects.P.points,[[180,80,0]])
 assert.throws(()=>sample(s.replace('1,m','1,s')),/dimension/)
 assert.throws(()=>sample(s.replace('80,cm','80,furlong')),/unit/)
})
test('isotope tags survive skeletal rendering and remain separate from site numbers',()=>{
 const s='molecule();C1(0,0);O(1,0);isotope(C1,13);bond(C1,O,2);skeletal()'
 assert.equal(sample(s).observations.sites[0].massNumber,13)
 assert.match(sample(s).svg,/>13<\/tspan>C/)
 assert.throws(()=>sample(s.replace('13','0')),/mass/)
})
test('a tree uses connectivity alone and rejects an unplaced cycle',()=>{
 const s='molecule();auto();bond(C1,C2);bond(C2,C3);bond(C2,O);bond(O,H)'
 const {sites}=sample(s).observations
 assert.equal(new Set(sites.map(p=>[p.x,p.y].join())).size,5)
 assert.throws(()=>sample(s+';bond(C3,C1)'),/tree/)
})
test('fused rings share exactly one edge without duplicating vertices',()=>{
 const s='molecule();ring(C1,C2,C3,C4,C5,C6);fuse(C1,C2,C7,C8,C9,C10);skeletal()'
 const {sites,bonds}=sample(s).observations
 assert.equal(sites.length,10)
 assert.equal(bonds.length,11)
 for(const {a,b} of bonds){
  const u=sites.find(p=>p.id===a),v=sites.find(p=>p.id===b)
  assert.ok(Math.abs(Math.hypot(u.x-v.x,u.y-v.y)-1)<1e-8)
 }
 assert.throws(()=>sample(s.replace('fuse(C1,C2','fuse(C1,C3')),/edge/)
})
test('public complexes, gate timing and derivatives are rendered objects',()=>{
 const o=sample('model();A=dot(0,0);B=dot(2,0);C=dot(0,2);K=simplicialComplex(triangle(A,B,C));Z=complexBoundary(K);show(K,Z)').observations.objects
 assert.equal(o.K.euler,1)
 assert.equal(o.Z.isBoundary,true)
 const logic='model();T=logictruth(input(a,0),input(b,0),gate(y,and,2,a,b));W=logictiming(10,input(a,0),input(b,1),gate(y,and,2,a,b),change(a,1,1));show(W)'
 assert.deepEqual(sample(logic).observations.objects.W.traces.y,[[0,0],[3,1]])
 const motion=sample('model();P=trajectory(t,t^2,0,2,70);V=velocity(P,1);A=acceleration(P,1);show(P,V,A)').observations.objects
 assert.equal(motion.V.arrow,true)
 assert.ok(Math.abs(motion.A.vector[1]-2)<1e-6)
})
test('damped oscillators and rolling wheel export through editable source',()=>{
 for(const s of ['u=drag(1,0,6);S=spring(1,.2,1,2,0);P=displacement(S,u);show(P);handle(P)','u=drag(1,0,6);P=rolling(1,2,u);show(P);handle(P)']){
  const o=sample(s).observations.objects
  if(o.S){
   assert.equal(o.P.points[0][1],2)
   assert.doesNotThrow(()=>structuredClone(o))
  }else{
   assert.deepEqual(o.P.contactVelocity,[0,0])
   assert.ok(o.P.lines.length>0)
  }
  for(const format of ['static-svg','interactive-svg','animated-svg']){
   const rev=sdk.createRevision(s,{format})
   assert.equal(sdk.rebuildRevision(rev.manifest).artifact,rev.artifact)
  }
 }
})
test('logic truth tables have drawable digits and timing is invariant to time units',()=>{
 const table=sample('model();T=logictruth(input(a,0),input(b,0),gate(y,xor,1,a,b));show(T)')
 assert.equal(table.observations.objects.T.rows[2].y,1)
 assert.match(table.svg,/<path/)
 const s='model();W=logictiming(10,input(a,0),gate(b,not,1,a),change(a,2,1));show(W)'
 const long=s.replace('(10,','(10000,').replace('not,1','not,1000').replace('a,2,','a,2000,')
 assert.deepEqual(sample(s).observations.objects.W.lines,sample(long).observations.objects.W.lines)
})
