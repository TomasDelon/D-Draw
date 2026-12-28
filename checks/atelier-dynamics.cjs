'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const sdk=require('../sdk')
const dir=__dirname+'/../sdk/examples/atelier/dynamics'
const source=id=>fs.readFileSync(dir+'/'+id+'.dd','utf8').trim()
const program=id=>sdk.compileProgram(source(id))
const {sin,cos,hypot,PI:pi}=Math
function near(x,y,tol=1e-8){
 assert.ok(Math.abs(x-y)<tol, x+' differs from '+y+' by '+Math.abs(x-y))
}
test('equal-time sectors satisfy Kepler’s equation, area and vis-viva for both focus limits',()=>{
 const run=program('kepler-areas')
 for(const f of [408,480,535,570]){
  for(let i=0;i<=120;i++){
   const {angle:u,mean:m,e,areaNear,areaFar,radius:r,speed:v}=run(i*run.seconds/120,{f})
   near(u-e*sin(u),m)
   near(r,246*(1-e*cos(u)))
   near(areaNear,pi*246**2*Math.sqrt(1-e*e)/10,1e-5)
   near(areaFar,areaNear,1e-5)
   near((v/57)**2,2*246/r-1)
  }
 }
})
test('constriction conserves flux and total head in a horizontal channel',()=>{
 const run=program('pressure-head')
 let max=0
 for(let x=228;x<=645;x+=3){
  const r=run(0,{x})
  near(94*r.speed1,r.halfHeight*r.speed2)
  near(9.81*r.headDifference+.5*r.speed1**2,.5*r.speed2**2)
  if(x>=367&&x<=509)near(r.halfHeight,46)
  max=Math.max(max,r.speed2)
 }
 near(max,2.45*94/46)
})
test('normalized complex state, Dirichlet walls and analytic expectation of position',()=>{
 const run=program('quantum-well')
 for(let j=0;j<=36;j++){
  const t=run.seconds*j/36
  const p=run(t)
  near(p.rho,p.real**2+p.imag**2)
  near(p.mass,1)
  near(p.moment,p.mean,1e-7)
  near(p.mean,.5-16*cos(6*pi*t/run.seconds)/(9*pi*pi))
  for(const x of [286,761])near(run(t,{x}).rho,0)
 }
})
test('positive charge obeys v cross B throughout its flight in both axial directions',()=>{
 const run=program('charged-helix')
 for(const rise of [-228,-85,0,192,228]){
  for(let i=0;i<=72;i++){
   const p=run(i*run.seconds/72,{rise}),h=.0001
   near(hypot(p.x,p.y),175)
   near(p.ax,p.vy*p.omega)
   near(p.ay,-p.vx*p.omega)
   near(p.vx*p.ax+p.vy*p.ay,0,1e-6)
   near(p.pitch,2*pi*p.vz/p.omega)
   if(i>0&&i<72){
    const t=i*run.seconds/72,L=run(t-h,{rise}),R=run(t+h,{rise})
    for(const k of ['x','y','z'])near((R[k]-L[k])/(2*h),p['v'+k],.00001)
   }
  }
 }
})
// Independent first-order system and generic RK4. Reconstruct the end
// positions directly to test the late separation curve, not just energy.
function derivative([a,b,u,v]){
 const c=cos(a-b),d=sin(a-b),x=-19.62*sin(a)-v*v*d,y=u*u*d-9.81*sin(b)
 return [u,v,(x-c*y)/(2-c*c),(2*y-c*x)/(2-c*c)]
}
function advance(p,dt){
 const add=(k,t)=>p.map((x,i)=>x+k[i]*t)
 const k=derivative(p),l=derivative(add(k,dt/2)),m=derivative(add(l,dt/2)),n=derivative(add(m,dt))
 return add(k.map((x,i)=>x+2*l[i]+2*m[i]+n[i]),dt/6)
}
test('double pendulum through 6.6 s versus 10× finer integration',()=>{
 const run=program('double-pendulum')
 let max=0,energy=0
 for(const a of [1.67,1.87,2.12,2.17,2.42,2.47,2.52]){
  let p=[a,-1.05,0,0],q=[a+.005,-1.05,0,0]
  const start=run(.4,{a})
  for(let i=1;i<=13200;i++){
   p=advance(p,.0005);q=advance(q,.0005)
   if(i%100===0){
    const r=run(.4+i/2000,{a})
    const d=hypot(sin(p[0])+sin(p[1])-sin(q[0])-sin(q[1]),cos(p[0])+cos(p[1])-cos(q[0])-cos(q[1]))
    max=Math.max(max,Math.abs(d-r.distance))
    energy=Math.max(energy,Math.abs(start.E-r.E),Math.abs(start.E2-r.E2))
   }
  }
 }
 console.log({maxDistanceError:max,maxEnergyDrift:energy})
 assert.ok(max<.01&&energy<.001)
})
test('all dynamic posters, timelines, standalone sources and numerical queries agree',()=>{
 for(const {id} of require(dir+'/catalog.json')){
  const s=source(id),run=program(id),sample=sdk.compileSampler(s)
  for(const phase of [0,.5,.75,1]){
   const {svg,observations}=sample(phase)
   for(const [key,value] of Object.entries(run(phase*run.seconds)))near(observations.signals[key],value)
   assert.ok(!/NaN|undefined|Infinity/.test(svg))
  }
  for(const format of ['static-svg','interactive-svg','animated-svg']){
   const {artifact,manifest}=sdk.createRevision(s,{format,theme:'dark'})
   assert.equal(artifact.includes('<script'),format==='interactive-svg')
   assert.equal(artifact.includes('<animate '),format==='animated-svg')
   if(format==='interactive-svg'){
    const saved=sdk.recoverRevision(sdk.shareRevision(manifest,artifact))
    assert.equal(saved.manifest.source.input,s)
    assert.ok(sdk.rebuildRevision(saved.manifest).artifact===artifact)
   }
  }
 }
})
test('a change of units and a finer integration leave the physical relationship intact',()=>{
 const s=source('double-pendulum')
 const base=sdk.compileProgram(s)
 const pair=sdk.compileProgram(s.replace('L=1','L=2').replace('g=9.81','g=19.62'))
 for(const t of [0,.5,1.5,4,6.6]){
  const a=base(t),b=pair(t)
  near(b.distance,2*a.distance);near(b.E,4*a.E);near(b.theta,a.theta)
 }
 assert.throws(()=>sdk.compileProgram(s.replace('L=1','L=0')),/positive rod/)
 assert.throws(()=>sdk.compileProgram(s.replace('dt=.005','dt=.01')),/holds/)
 const fine=sdk.compileProgram(s.replace('n=1320','n=1400').replace('dt=.005','dt=6.6/n'))
 near(base(2).distance,fine(2).distance,.00001)
})
