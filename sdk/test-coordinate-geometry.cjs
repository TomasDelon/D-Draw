const test=require('node:test'),assert=require('node:assert/strict'),sdk=require('./index.cjs')
const sample=(s,t=0)=>sdk.sampleDrawing('model();'+s,t).observations.objects
test('focus to sloped directrix ratios hold on every returned branch',()=>{
 for(const e of [.5,1,1.5]){
  const o=sample('F=dot(1,2);A=dot(-1,1);B=dot(1,-1);K=conic(F,A,B,'+e+',12);show(K,F)')
  assert.equal(o.K.lines.length,e>1?2:1)
  for(const [x,y] of o.K.lines.flat())assert.ok(Math.abs(Math.hypot(x-1,y-2)*Math.SQRT2/Math.abs(x+y)-e)<1e-10)
 }
})
test('circle through pole becomes a line with exclusion and radial product preserved',()=>{
 const s='O=dot(0,0);A=dot(1,0);C=circle(A,1);I=invert(C,O,2);Q=invert(A,O,2);Z=invert(O,O,2);show(C,I,Q)'
 const {I,Q,Z}=sample(s)
 assert.deepEqual(I.excluded,[0,0,0])
 assert.ok(I.lines[0].every(p=>p[0]===2))
 assert.deepEqual(Q.points[0],[4,0,0])
 assert.equal(Z.type,'excluded')
 assert.equal(sample(s.replace('circle(A,1)','circle(A,2)')).I.type,'circle')
})
test('polar angle drives the linked ordinate without rescaling time',()=>{
 const s='u=parameter(0,0,2*pi);O=dot(0,0);C=circle(O,1);P=polarPoint(O,1,u);S=ordinate(P,u);show(C,P);panel(S);handle(P)'
 for(let j=0;j<=16;j++){
  const {P,S}=sample(s,j/32)
  assert.ok(Math.abs(P.points[0][1]-Math.sin(j*Math.PI/8))<1e-11)
  assert.equal(S.points[0][1],P.points[0][1])
 }
})
test('a coordinate slice yields a cube, the central diagonal slice an octahedron',()=>{
 for(const [n,d,v,e] of [['0,0,0,1',0,8,12],['0,0,0,1',1,8,12],['1,1,1,1',0,6,12],['1,1,1,1',2,4,6],['1,1,1,1',4,1,0],['1,1,1,1',5,0,0]]){
  const k=sample('K=section4('+n+','+d+');O=dot(0,0,0);show(K,O)').K
  assert.equal(k.vertices4.length,v)
  assert.equal(k.lines.length,e)
  for(const p of k.vertices4)assert.ok(Math.abs(n.split(',').reduce((s,c,i)=>s+c*p[i],0)-d)<1e-10)
 }
})
