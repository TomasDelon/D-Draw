'use strict'
const sdk=require('../sdk'),assert=require('node:assert/strict')
const {read}=require('./language.cjs')
const {expr}=require('../sdk/lab-api.cjs')()
const near=(x,y)=>assert(Math.abs(x-y)<1e-6,x+' != '+y)
const same=(a,b)=>{assert.equal(a.length,b.length);a.forEach((v,i)=>near(v,b[i]))}
const once=(id,f)=>{f(sdk.sampleDrawing(read(id),0).observations);console.log(id+' passed')}
const phases=(id,f)=>{
 const sample=sdk.compileSampler(read(id))
 for(let i=0;i<=24;i++)f(sample(i/24).observations)
 console.log(id+' passed')
}
const curve=c=>{const points=c.lines.flat();assert(points.length>10);return points}
const closed=c=>{const p=curve(c);same(p[0],p.at(-1));return p}
for(const id of ['mo-bius-band','klein-bottle'])once(id,({geometry:g})=>{
 const fs=g.coords.map(c=>expr(c,['u','v']))
 const at=(u,v)=>fs.map(f=>f(u,v))
 const [u0,u1]=g.u,[v0,v1]=g.v
 for(let i=0;i<=24;i++){
  const v=v0+(v1-v0)*i/24
  same(at(u0,v),at(u1,v0+v1-v))
  if(id==='klein-bottle')same(at(u1*i/24,v0),at(u1*i/24,v1))
 }
 assert(Math.hypot(...at(u0,v0+.3).map((x,i)=>x-at(u1,v0+.3)[i]))>.1)
})
once('trefoil-knot',({geometry:g})=>{
 const knot=g.objects[0]
 const fs=knot.coords.map(c=>expr(c,['t','R','r']))
 const at=t=>fs.map(f=>f(t,knot.constants.R,knot.constants.r))
 same(at(knot.u[0]),at(knot.u[1]))
 for(let j=0;j<3;j++){
  const t=(.5+j)*Math.PI/3
  const p=at(t),q=at(t+Math.PI)
  same(p.slice(0,2),q.slice(0,2))
  assert(Math.abs(p[2]-q[2])>2*knot.tubeRadius)
 }
})
once('saddle',({objects:{S,A,B}})=>{
 for(const [x,y,z] of S.faces.flat())near(2*z,x*x-y*y)
 for(const [x,y,z] of curve(A)){near(y,0);near(2*z,x*x)}
 for(const [x,y,z] of curve(B)){near(x,0);near(2*z,-y*y)}
})
once('catenoid',({objects:{S,K}})=>{
 for(const [x,y,z] of S.faces.flat())near(Math.hypot(x,y),Math.cosh(z))
 for(const [x,y,z] of closed(K)){near(z,0);near(Math.hypot(x,y),1)}
})
once('circular-helix',({objects:{H,A,B}})=>{
 for(const [x,y,z] of curve(H))same([x,y],[Math.cos(z*5),Math.sin(z*5)])
 same(A.points[0].slice(0,2),B.points[0].slice(0,2))
 near(B.points[0][2]-A.points[0][2],2*Math.PI/5)
})
once('viviani-s-curve',({objects:{C}})=>{
 for(const [x,y,z] of closed(C)){near(Math.hypot(x,y,z),2);near(Math.hypot(x-1,y),1)}
})
once('torus-and-fundamental-cycles',({objects:{A,B,P,Q}})=>{
 for(const [x,y,z] of [...closed(A),...closed(B),...P.points,...Q.points])near(Math.hypot(Math.hypot(x,y)-2,z),.7)
 for(const [,y] of curve(B))near(y,0)
 for(const [,,z] of curve(A))near(z,P.points[0][2])
})
once('great-circle-geodesic',({objects:{G,P,Q}})=>{
 for(const [x,y,z] of [...closed(G),...P.points,...Q.points]){near(Math.hypot(x,y,z),1);near(z,.65*y)}
})
for(const [id,r] of [['oblique-sphere-section',3],['tilted-cutting-plane',2]])phases(id,o=>{
 same(o.points.F,o.normal.map(x=>x*o.offset))
 if(Math.abs(o.offset)<=r){near(o.radius**2+o.offset**2,r*r);near(o.area,Math.PI*o.radius**2)}
 else assert(!o.area)
})
once('cube-diagonal',({points:{A,B}})=>near(Math.hypot(...A.map((v,i)=>v-B[i])),2*Math.sqrt(3)))
once('spatial-projection',({points:{A,P}})=>same(P,[A[0],A[1],0]))
phases('two-circles-in-a-torus',({height:h,radii:r})=>{
 if(Math.abs(h)>.7)return assert.equal(r.length,0)
 const d=Math.sqrt(.49-h*h)
 same(r.slice().sort((x,y)=>x-y),[2-d,2+d])
})
phases('horizontal-section-of-a-helicoid',({height:h,endpoints:[a,b]})=>{
 const t=2*Math.PI*h/1.6
 for(const [x,y,z] of [a,b]){near(x*Math.sin(t),y*Math.cos(t));near(z,h);near(Math.hypot(x,y),2)}
 same(a,[-b[0],-b[1],h])
})
