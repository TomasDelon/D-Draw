'use strict'
const sdk=require('../sdk'),assert=require('node:assert/strict')
const {read}=require('./language.cjs')
const near=(x,y,tol=1e-6)=>assert(Math.abs(x-y)<tol,x+' != '+y)
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const check=(id,test)=>{
 const sample=sdk.compileSampler(read(id))
 for(let i=0;i<=32;i++)test(sample(i/32).observations,i/32)
 console.log(id+' passed')
}
check('rolling-contact',({objects:{W,C,I}})=>{
 const [x,y]=W.points[0]
 near(x,W.center[0]-Math.sin(W.angle));near(y,1-Math.cos(W.angle))
 near(C.points[0][0],W.angle);near(I.points[0][1],0)
 near(Math.hypot(...W.contactVelocity),0)
})
for(const id of ['pendulum-and-phase-portrait','damped-pendulum']){
 let energy=Infinity
 check(id,o=>{
  near(o.energy,o.velocity**2/2+9.81*(1-Math.cos(o.angle)))
  if(id==='damped-pendulum')assert(o.energy<=energy+1e-7)
  else near(o.energy,o.initialEnergy,2e-6)
  energy=o.energy
 })
}
check('velocity-and-acceleration-in-circular-motion',({objects:{P,V,A}},phase)=>{
 const [x,y]=P.points[0],w=2*Math.PI/3
 near(x,2*Math.cos(phase*2*Math.PI));near(y,2*Math.sin(phase*2*Math.PI))
 near(V.points[0][0]-x,-.35*w*y);near(V.points[0][1]-y,.35*w*x)
 near(A.points[0][0]-x,-.12*w*w*x);near(A.points[0][1]-y,-.12*w*w*y)
})
check('reflection-at-a-mirror',({objects:{O,N,S,R}})=>{
 near(O.points[0][0],N.points[0][0]);near(S.points[0][0],-R.points[0][0]);near(S.points[0][1],R.points[0][1])
 assert(S.points[0][1]>0&&R.points[0][1]>0)
})
check('meshing-gears',({objects:{A,B}},phase)=>{
 const u=2*Math.PI*phase
 near(A.points[0][0],Math.cos(2*u));near(A.points[0][1],Math.sin(2*u))
 near(B.points[0][0],3+2*Math.cos(-u));near(B.points[0][1],2*Math.sin(-u))
})
check('slider-crank',({objects:{A,B}})=>{
 near(Math.hypot(...A.points[0]),1);near(B.points[0][1],0)
 near(Math.hypot(...B.points[0].map((x,i)=>x-A.points[0][i])),2)
 assert(B.points[0][0]>A.points[0][0])
})
for(const id of ['even-parity','binary-suffix','epsilon-closure']){
 for(const word of id==='epsilon-closure'?['','x','xyy','xx','yy']:['','0','1','10','11','10110']){
  const s=read(id).replace(/(run|nfa)\("[^"]*"\)/,'$1("'+word+'")')
  const {walk}=sdk.sampleDrawing(s,0).observations
  const accepts=w=>id==='epsilon-closure'?/^xy*$/.test(w):id==='even-parity'?w.replaceAll('0','').length%2===0:w.endsWith('1')
  assert.equal(walk.accepted,accepts(word))
  for(let i=0;i<=word.length;i++){
   const prefix=word.slice(0,i)
   if(walk.steps)assert.deepEqual(walk.steps[i].states,!i?['A','B']:accepts(prefix)?['C']:[])
   else assert.equal(walk.vertices[i],(id==='even-parity'?'EO':'BA')[+!accepts(prefix)])
  }
 }
 console.log(id+' passed')
}
for(const id of ['skeletal-and-explicit-views','fused-rings','stereochemistry']){
 const o=sdk.sampleDrawing(read(id),0).observations
 assert.equal(new Set(o.bonds.map(b=>b.id)).size,o.bonds.length)
 if(id==='fused-rings'){assert.equal(o.bonds.length,11);assert.equal(o.bonds.filter(b=>b.id==='C1:C2').length,1)}
 if(id==='skeletal-and-explicit-views'){assert.equal(o.totalCharge,1);assert.equal(new Set(o.hydrogenIds.map(h=>h.parent)).size,6)}
 if(id==='stereochemistry'){assert.equal(o.bonds.find(b=>b.b==='F').stereo,'wedge');assert.equal(o.bonds.find(b=>b.b==='Br').stereo,'dash')}
 console.log(id+' passed')
}
check('tangent-to-a-parabola',({points:{P},slopes})=>{near(P[1],P[0]**2/2);near(slopes.P,P[0])})
check('secant-limit',({points:{Q},secantSlopes})=>near(secantSlopes[1],Q[0]===0?1:Math.sin(Q[0])/Q[0]))
check('signed-area-between-crossing-curves',o=>{
 const primitive=x=>x*x/2+.175*Math.cos(2*x)
 near(o.signedArea,primitive(o.b)-primitive(o.a),1e-4)
 near(o.area,primitive(o.b)+primitive(o.a)-2*primitive(0),1e-4)
})
check('frenet-frame-on-a-helix',({tangent:t,normal:n,binormal:b})=>{
 near(dot(t,n),0);near(dot(t,t),1);near(dot(n,n),1)
 for(let i=0;i<3;i++){const j=(i+1)%3,k=(i+2)%3;near(t[j]*n[k]-t[k]*n[j],b[i])}
})
check('which-way-is-steepest-on-a-saddle-',({u,v,gradient,steepestSlope,directionalSlope})=>{
 near(gradient[0],u);near(gradient[1],-v);near(steepestSlope,Math.hypot(u,v))
 assert(Math.abs(directionalSlope)<=steepestSlope+1e-7)
})
