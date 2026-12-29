'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const sdk=require('../sdk')
const read=id=>fs.readFileSync(path.join(__dirname,'../sdk/examples/verification/recovered',id+'.dd'),'utf8').trim()
function sample(id,values={},phase=0){
 let src=read(id)
 for(const [name,value] of Object.entries(values)){
  src=src.replace(new RegExp('^'+name+'=drag[(][^,]+','m'),name+'=drag('+value)
  assert.ok(src.includes(name+'=drag('+value+','))
 }
 return sdk.sampleDrawing(src,phase).observations.signals
}
const near=(x,y,tol=1e-7)=>assert.ok(Math.abs(x-y)<tol,x+' != '+y)
for(const [id] of require('../gallery/recovered-03.json')){
 const source=read(id)
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const revision=sdk.createRevision(source,{format,theme:'dark'})
  assert.doesNotMatch(revision.artifact,/\b(?:NaN|Infinity)\b/)
  const doc=sdk.recoverRevision(sdk.shareRevision(revision.manifest,revision.artifact))
  assert.equal(doc.manifest.source.input,source)
 }
}
for(const u of [-3.49,-2,-1,0,.37]){
 const r=sample('central-angle',{u})
 near(r.central,2*r.inscribed)
}
for(const u of [0,.5,1,2,4])for(const v of [0,.12,1,2,4]){
 const r=sample('uniform-root',{u,v})
 near(r.delta,r.epsilon**2)
 if(r.distance<r.delta)assert(r.error<r.epsilon)
 const s=sample('corner-cone',{a:u/2,b:v/2})
 assert(s.change<=s.distance+1e-12)
}
for(const d of [37,45,94,95,96,190,245,306]){
 const r=sample('lens-rays',{d})
 near(r.finite,Number(d!==95))
 if(d===95)near(r.visible,0)
 else near(1/r.image+1/d,1/95)
}
for(const d of [23,68,136]){
 const r=sample('fringes-screen',{d})
 near(r.center,1)
 near(r.upper,r.lower)
 near(r.upper,.5+.5*Math.cos(2*Math.PI*(Math.hypot(450,80+d)-Math.hypot(450,80-d))/34))
}
for(const b of [96,246,247,248,623]){
 const r=sample('quadratic-secant',{b})
 near(r.error,0)
 near(r.slope,(247+b-622)/374)
}
for(const u of [-112,0,205])near(sample('shear-measure',{u}).area,275*207)
for(let i=0;i<=16;i++){
 const u=i/16,a=2*Math.PI*u
 const p=sample('flight-vectors',{u})
 near(p.vy/p.vx,852*(2*u-1)/510)
 near(p.gy,94)
 const c=sample('crank-velocity',{a})
 near(c.rod,332)
 near(c.velocityConstraint,0)
 const r=sample('phase-circle',{},u)
 near(r.energy,1)
 near(r.velocity,-Math.sin(2*a))
 const m=sample('modal-exchange',{},u)
 near(m.symmetric,Math.cos(4*a))
 near(m.antisymmetric,Math.cos(5*a))
 const z=sample('squared-disk',{x:180+130*Math.cos(a),y:255-130*Math.sin(a)})
 near(z.squareReal,(130/145)**2*Math.cos(2*a))
 near(z.squareImag,(130/145)**2*Math.sin(2*a))
 if(i>0&&i<16){
  const h=1e-5, mid=sample('four-bar-trace',{},u)
  const before=sample('four-bar-trace',{},u-h),after=sample('four-bar-trace',{},u+h)
  for(const axis of ['x','y'])near(mid['v'+axis],(after[axis]-before[axis])/(4*Math.PI*h),1e-4)
 }
}
for(const h of [-3,-2,-1,-.999,0,.999,1,2,3]){
 const {high,low,middle}=sample('diagonal-slice',{h})
 near(high+low+middle,h)
 assert(high<=1&&low>=-1&&high>=middle&&middle>=low)
 const vertices=new Set([[high,low,middle],[high,middle,low]].flatMap(([x,y,z])=>[[x,y,z],[y,z,x],[z,x,y]]).map(v=>v.join(',')))
 assert.equal(vertices.size,Math.abs(h)===3?1:Math.abs(h)>=1?3:6)
}
for(const u of [-1,-.4,0,.6,1]){
 const {x,y,z}=sample('saddle-rulings',{u})
 near(x,u)
 near(z,x*y)
}
console.log('14 drawings in three SVG formats, geometric and motion invariants passed')
