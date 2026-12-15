const sdk=require('./index.cjs'),assert=require('node:assert/strict'),test=require('node:test')
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y)
const objects=src=>sdk.sampleDrawing(src,0).observations.objects
const line='A=dot(-1,0,1);B=dot(1,0,1);L=line(A,B,3)'
test('a line has a finite display length and preserves direction',()=>{
 const {L}=objects(line+';show(L,A,B)')
 assert.deepEqual(L.lines,[[[-3,0,1],[3,0,1]]])
 assert.throws(()=>objects(line.replace('A,B,3','A,A,3')+';show(L)'),/distinct/)
})
const plane='A=dot(4,0,1);B=dot(5,0,1);C=dot(4,1,1);P=plane(A,B,C)'
test('plane through three points is centered near its construction',()=>{
 const {P}=objects(plane+';show(P,A,B,C)')
 near(P.plane.d,1)
 near(P.points[0][0],13/3)
 assert.throws(()=>objects(plane.replace('A,B,C','A,A,C')+';show(P)'),/collinear/)
})
test('projection onto infinite planes and lines extends beyond the drawing',()=>{
 const {H,K}=objects(line+';P=plane(1,1,0,0);Q=dot(5,1,3);H=project(Q,P);K=project(Q,L);show(H,K,L)')
 assert.deepEqual(K.points[0],[5,0,1])
 H.points[0].forEach((x,i)=>near(x,[2,-2,3][i]))
})
test('reflection in a translated plane is an involution',()=>{
 const {M,N}=objects('P=plane(z=2);A=dot(1,2,-3);M=reflect(A,P);N=reflect(M,P);show(P,M,N)')
 assert.deepEqual(M.points,[[1,2,7]])
 assert.deepEqual(N.points,[[1,2,-3]])
})
test('tangent plane at a point on a translated sphere',()=>{
 const src='S=sphere(2,1,0,0);Q=dot(1,2,0);T=tangentPlane(S,Q);C=intersect(S,T);show(S.glass,T.faint,C)'
 assert.deepEqual(objects(src).C.points,[[1,2,0]])
 assert.throws(()=>objects(src.replace('1,2,0','1,1,0')),/on the sphere/)
})
test('a line meets a plane at one point, nowhere or along its length',()=>{
 const cut=p=>objects(line+';P=plane('+p+');X=intersect(P,L);show(P,L,X)').X
 assert.deepEqual(cut('x=5').points,[[5,0,1]])
 assert.equal(cut('z=2').type,'empty')
 assert.equal(cut('z=1').type,'line')
})
test('sphere crossings are ordered along a directed line through tangency',()=>{
 const cut=z=>objects(line+';S=sphere(2,0,0,'+z+');X=intersect(S,L);show(S.glass,L,X)').X
 assert.deepEqual(cut(1).points,[[-2,0,1],[2,0,1]])
 assert.deepEqual(cut(3).points,[[0,0,1]])
 assert.equal(cut(4).type,'empty')
})
test('oblique planes share a line and distinguish coincident supports',()=>{
 const cut=p=>objects('P=plane(1,1,0,3);Q=plane('+p+');X=intersect(P,Q);show(P.faint,Q.faint,X)').X
 for(const [x,y,z] of cut('0,1,1,5').lines[0]){near(x+y,3);near(y+z,5)}
 assert.equal(cut('-2,-2,0,-6').type,'coincident')
 assert.equal(cut('1,1,0,4').type,'empty')
})
test('two spheres have a circle, tangency, empty or coincident intersection',()=>{
 const cut=x=>objects('S=sphere(2);T=sphere(2,'+x+',0,0);C=intersect(S,T);show(S.glass,T.glass,C.highlight)').C
 near(cut(2).radius,Math.sqrt(3))
 assert.deepEqual(cut(4).points,[[2,0,0]])
 assert.equal(cut(5).type,'empty')
 assert.equal(cut(0).type,'coincident')
})
test('oblique cuts clip to finite cylinder walls, including vertical and tangent cuts',()=>{
 const cut=p=>objects('S=cylinder(1,-.5,.5);P=plane('+p+');C=intersect(S,P);show(S.glass,P.faint,C.highlight)').C
 const arcs=cut('1,0,1,0').lines
 assert.equal(arcs.length,2)
 for(const line of arcs){
  near(Math.abs(line[0][2]),.5); near(Math.abs(line.at(-1)[2]),.5)
  for(const [x,y,z] of line){near(x*x+y*y,1);near(x+z,0);assert.ok(Math.abs(z)<.50000001)}
 }
 assert.equal(cut('x=0').lines.length,2)
 assert.equal(cut('x=1').lines.length,1)
 assert.equal(cut('x=2').type,'empty')
 assert.equal(cut('z=.5').lines.length,1)
 assert.equal(cut('1,0,1,1.5').points.length,1)
})
test('a point-defined plane does not draw an extra centroid',()=>{
 assert.ok(!objects(plane+';show(P,A,B,C)').P.dots)
})
test('explicit models can use the sphere tangent without material hints',()=>{
 const src='model();S=sphere(2);P=dot(0,0,2);T=tangentPlane(S,P);show(S,T,P)'
 near(objects(src).T.plane.d,2)
})
test('almost vertical cylinder cuts still end exactly at both rims',()=>{
 const {C}=objects('S=cylinder(1,-1,1);P=plane(1,0,.000000000001,0);C=intersect(S,P);show(P,S,C)')
 assert.equal(C.lines.length,2)
 for(const line of C.lines){
  near(Math.min(...line.map(p=>p[2])),-1)
  near(Math.max(...line.map(p=>p[2])),1)
 }
})
test('the ten editable studies retain their defining relationships during motion',()=>{
 const studies=require('./examples/verification/spatial-tools.json')
 for(const t of [0,.125,.25,.375,.5]){
  const at=name=>sdk.sampleDrawing(studies[name],t).observations.objects
  const p=o=>o.points[0]
  const {A,B,L}=at('Line')
  for(let i=0;i<3;i++)near(2*L.line.p[i],p(A)[i]+p(B)[i])
  const tri=at('Three points')
  for(const key of ['A','B','C'])near(p(tri[key]).reduce((s,x,i)=>s+x*tri.P.plane.n[i],0),tri.P.plane.d)
  const proj=at('Projection'),[x,y,z]=p(proj.H)
  near(x+2*z,0);near(y,.85);near(2*(x+.8),z-p(proj.A)[2])
  const mirror=at('Reflection')
  near(p(mirror.B)[2],-p(mirror.A)[2])
  const tangent=at('Tangent plane')
  near(tangent.T.plane.d,2)
  const height=-1.4+5.6*t
  const pierce=p(at('Piercing point').X)
  near(pierce[2],height);near(pierce[0],height/1.5)
  const sec=at('Secant').X
  if(t===0||t===.5)assert.equal(sec.type,'empty')
  else for(const q of sec.points)near(Math.hypot(...q),2)
  for(const [x,y,z] of at('Two planes').L.lines[0]){near(x+y,0);near(z,-1.5+6*t)}
  for(const [x,y,z] of at('Two spheres').C.lines[0]){near(x,0);near(y*y+z*z,1.75)}
  for(const [x,y,z] of at('Cylinder section').C.lines.flat()){near(x*x+y*y,1.96);near(x+z,-2.2+8.8*t)}
 }
})
