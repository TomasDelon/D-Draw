'use strict'
// Capability probes for the design review. No prototype code runs in the SDK.
const assert=require('node:assert/strict')
const sdk=require('../sdk')
function object(expression){
 const {svg,observations}=sdk.sampleDrawing('model();A='+expression+';show(A)',0)
 assert(svg.includes('<svg'))
 return observations.objects.A
}
function near(a,b,epsilon=1e-8){assert(Math.abs(a-b)<epsilon,a+' vs '+b)}
// Reproduce the reference's sampling schedule independently of the SDK.
function path(x0){
 const field=([x,y,z])=>[10*(y-x),x*(28-z)-y,x*y-8*z/3]
 const advance=(p,v,t)=>p.map((x,j)=>x+t*v[j])
 const points=[]
 let p=[x0,1,1]
 for(let i=0;i<=16000;i++){
  if(i%2===0)points.push(p)
  const k=field(p),l=field(advance(p,k,.0025)),m=field(advance(p,l,.0025)),n=field(advance(p,m,.005))
  p=p.map((v,j)=>v+.005*(k[j]+2*l[j]+2*m[j]+n[j])/6)
 }
 return points
}
for(const x of [1,1.001]){
 const a=object('solve(10*(y-x),x*(28-z)-y,x*y-8*z/3,'+x+',1,1,0,80,8000)')
 const ref=path(x)
 assert.equal(a.points.length,ref.length)
 const error=a.points.map((p,i)=>Math.hypot(...p.map((v,j)=>v-ref[i][j])))
 console.log('Initial x',x,'samples',a.points.length,'max deviation through t=1',Math.max(...error.slice(0,101)),'through t=80',Math.max(...error))
 assert(Math.max(...error.slice(0,101))<1e-9)
}
for(const sign of [-1,1]){
 const arc=object('hyperbolicArc(.5,0,0,'+sign*.5+')')
 for(const [x,y] of arc.points)near((x-1.25)**2+(y-sign*1.25)**2,2*1.25**2-1)
 const axis=object('hyperbolicArc(-.7,0,.7,0)')
 for(const [,y] of axis.points)near(y,0)
}
// Unit-circle reflection from an editable source using ordinary expressions.
const mirror=`scene(400,400,1)
a=2*pi*t
x=cos(a)
y=sin(a)
u=x-.61
v=y+.17
k=2*(u*x+v*y)
r=u-k*x
s=v-k*y
l=k/(u^2+v^2)
observe(normal,r*x+s*y)
observe(tangent,r*y-s*x)
observe(radius,hypot(x+l*r,y+l*s))
path(none,#91edfa,1,1,M(322,234),L(200+200*x,200-200*y),L(200+200*(x+l*r),200-200*(y+l*s)))`
const sample=sdk.compileSampler(mirror)
for(let i=0;i<144;i++){
 const a=i*Math.PI/72,x=Math.cos(a),y=Math.sin(a)
 const out=sample(i/144).observations.signals
 near(out.normal,-(1-.61*x+.17*y))
 near(out.tangent,-.61*y-.17*x)
 near(out.radius,1)
}
const wave=object('wave(sin(pi*x)*sin(pi*y),1,.1,1,21)')
assert(wave.faces.length>0)
console.log('Arc orthogonality and diameters, 144 reflections and square-domain wave mesh passed')
