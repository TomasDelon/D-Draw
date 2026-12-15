'use strict'
const {read}=require('./language.cjs')
const {sampleDrawing}=require('../sdk')
const assert=require('node:assert/strict')
const sample=(id,t)=>sampleDrawing(read(id,'atlas'),t).observations.objects
const near=(x,y,tol=1e-8)=>assert(Math.abs(x-y)<tol,x+' vs '+y)
const distance=(p,q)=>Math.hypot(...p.map((x,i)=>x-q[i]))
const dot=(p,q)=>p.reduce((v,x,i)=>v+x*q[i],0)
function incidence(lines){
 const endpoints=new Map(),edges=new Set()
 const key=p=>p.map(x=>Math.round(x*1e8)).join(',')
 for(const line of lines){
  assert.equal(line.length,2)
  const [a,b]=line.map(key)
  assert.notEqual(a,b,'degenerate edge')
  const k=[a,b].sort().join('/')
  assert(!edges.has(k),'duplicate section edge')
  edges.add(k)
  for(const p of line){
   if(!endpoints.has(key(p)))endpoints.set(key(p),{p,n:0})
   endpoints.get(key(p)).n++
  }
 }
 assert(lines.length>0)
 for(const {n} of endpoints.values())assert(n===1||n===2,'section branching')
 return [...endpoints.values()].filter(e=>e.n===1).map(e=>e.p)
}
let coneError=0,saddleError=0
for(let i=0;i<=64;i++){
 const phase=i/128
 const cone=sample('M10-C',phase),k=cone.P.points[0][2]-.5
 // The finite cone stops at |z|=2. The upper branch reaches z=2 at
 // k=.75, the lower one first touches z=-2 at k=1.25.
 for(const [x,y,z] of cone.C.lines.flat()){
  near(z,.5+k*x)
  const error=Math.abs(Math.abs(z)-Math.hypot(x,y))
  coneError=Math.max(coneError,error)
  assert(error<=2*(1-Math.cos(Math.PI/36))+1e-8)
 }
 const ends=incidence(cone.C.lines)
 assert.equal(ends.length,(i>30?2:0)+(i>50?2:0),'edge count k='+k)
 for(const p of ends)near(Math.abs(p[2]),2)
 const saddle=sample('M11-C',phase),[u,v,w]=saddle.P.points[0]
 near(w,Math.cos(2*Math.PI*i/64))
 for(const [x,y,z] of saddle.C.lines.flat()){
  near(x*v-y*u,0)
  const error=Math.abs(z-(x*x-y*y))
  saddleError=Math.max(saddleError,error)
  // Linear interpolation of a quadratic on one cell edge.
  assert(error<=(2/14)**2/4+1e-8)
 }
 const boundary=incidence(saddle.C.lines)
 assert.equal(boundary.length,2)
 for(const [x,y] of boundary)near(Math.max(Math.abs(x),Math.abs(y)),1)
 const band=sample('M12-A',phase),p=band.P.points[0],q=band.Q.points[0]
 const normal=q.map((x,j)=>x-p[j]),angle=Math.PI*i/32
 near(dot(normal,[-p[1],p[0],0]),0)
 near(dot(normal,[Math.cos(angle/2)*Math.cos(angle),Math.cos(angle/2)*Math.sin(angle),Math.sin(angle/2)]),0)
 near(distance(p,q),1)
 if(i===0||i===64)near(normal[2],i===0?-1:1)
}
for(const phase of [...Array.from({length:65},(_,i)=>i/128),.25-1e-6,.25+1e-6,.5-1e-6,.5+1e-6]){
 const {P,Q}=sample('M12-C',phase)
 const [u,v]=Q.points[0].map(x=>x*Math.PI)
 const radius=2+.7*Math.cos(v)
 near(distance(P.points[0],[radius*Math.cos(u),radius*Math.sin(u),.7*Math.sin(v)]),0)
}
console.log('Section endpoints and mesh errors, transported normals and torus seam agreement passed',{coneError,saddleError})
