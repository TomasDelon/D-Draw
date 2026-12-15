'use strict'
const sdk=require('../sdk'),assert=require('node:assert/strict')
const {read}=require('./language.cjs')
const delta=(a,b)=>a.map((v,i)=>v-b[i])
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const det=([x,y],[u,v])=>x*v-y*u
const near=(x,y)=>assert(Math.abs(x-y)<1e-7,x+' != '+y)
const same=(a,b)=>near(Math.hypot(...delta(a,b)),0)
function check(id,test){
 const sample=sdk.compileSampler(read(id))
 for(let i=0;i<=24;i++){
  const o=sample(i/48).observations
  test(o.points||o)
 }
 console.log(id+' passed')
}
check('unit-circle-projections',({P,U,V})=>{
 near(Math.hypot(...P),1);same(U,[P[0],0]);same(V,[0,P[1]])
})
check('varignon-s-parallelogram',({A,B,C,D,E,F,G,H})=>{
 for(const [a,b,m] of [[A,B,E],[B,C,F],[C,D,G],[D,A,H]])same(m,a.map((v,i)=>(v+b[i])/2))
 same(delta(F,E),delta(G,H));same(delta(H,E),delta(G,F))
})
check('angle-in-a-semicircle',({A,B,P})=>{
 assert(Math.min(Math.hypot(...delta(A,P)),Math.hypot(...delta(B,P)))>0)
 near(dot(delta(A,P),delta(B,P)),0)
})
check('bisecting-a-chord',({O,A,B,M})=>{
 near(dot(delta(M,O),delta(A,B)),0);same(delta(A,M),delta(M,B))
})
check('area-preserving-shear',({O,A,P,Q})=>{
 near(det(delta(A,O),delta(P,O)),det(delta(A,O),delta(Q,O)))
 near(Q[0]-P[0],P[1])
})
check('incircle-contacts',({I,A,B,C,D,E,F})=>{
 for(const [p,a,b] of [[D,A,B],[E,B,C],[F,C,A]]){
  near(det(delta(p,a),delta(b,a)),0);near(dot(delta(I,p),delta(b,a)),0)
  near(Math.hypot(...delta(I,p)),1)
 }
})
check('constant-area',({A,B,C,G})=>{
 near(det(delta(B,A),delta(C,A))/2,4)
 same(G,A.map((v,i)=>(v+B[i]+C[i])/3))
})
check('from-a-chord-to-tangency',({O,A,L,R})=>{
 if(A[1]>3){assert.equal(L,null);assert.equal(R,null);return}
 for(const p of [L,R]){near(Math.hypot(...delta(p,O)),3);near(p[1],A[1])}
 near(L[0],-R[0])
 if(A[1]===3)same(L,R)
})
check('orthogonal-decomposition',({u,v,projection,residual})=>{
 same(delta(v,projection),residual);near(dot(u,residual),0);near(det(u,projection),0)
})
check('rank-one-map',({P,Q})=>same(Q,[P[0],P[0]/2]))
check('roots-of-unity',points=>{
 for(let i=0;i<6;i++)same(points['Z'+i],[Math.cos(i*Math.PI/3),Math.sin(i*Math.PI/3)])
})
const height=read('triangle-altitude')
const spec=sdk.expandDrawing(height).spec
const rail=spec.shapes.find(s=>s.type==='segment'&&s.points[0]==='H')
assert(rail?.dashed,'Show the extension when the foot leaves the side')
for(const x of [-4,-3,0,3,4]){
 const source=height.replace('drag(-1,','drag('+x+',')
 const o=sdk.sampleDrawing(source,0).observations.points
 same(o.H,[x,-1]);same(o[rail.points[1]],[Math.min(3,Math.max(-3,x)),-1])
 const right=spec.shapes.find(s=>s.type==='right-angle')
 assert(Math.hypot(...delta(o[right.points[0]],o.H))>0)
 near(dot(delta(o.C,o.H),delta(o[right.points[0]],o.H)),0)
}
console.log('triangle-altitude passed')
for(const [width,height] of [[4,3],[2,5],[5,5]]){
 const s=read('pythagorean-squares').replace('B=(4,0)','B=('+width+',0)').replace('C=(0,3)','C=(0,'+height+')')
 const o=sdk.sampleDrawing(s,0).observations.points
 const areas=sdk.expandDrawing(s).spec.shapes.filter(q=>q.points?.length===4).map(q=>{
  const [a,b,c,d]=q.points.map(id=>o[id])
  const base=delta(b,a),side=delta(c,b)
  near(dot(base,side),0);same(delta(c,d),base);near(dot(base,base),dot(side,side))
  assert(det(base,side)<0)
  return Math.abs(det(base,side))
 })
 assert.equal(areas.length,3);near(areas[1],areas[0]+areas[2])
}
console.log('pythagorean-squares passed')
