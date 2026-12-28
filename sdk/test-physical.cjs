const sdk=require('./index.cjs'),test=require('node:test'),assert=require('node:assert/strict')
const near=(x,y,tol=1e-8)=>assert(Math.abs(x-y)<tol,x+' != '+y)
test('a dielectric conserves energy and switches to total internal reflection',()=>{
 const run=sdk.compileProgram(`program()
load(bench,optical)
a=input(0,-1.5,1.5)
r=interfaceRay(a,1,1.5)
s=interfaceRay(r.angle,1.5,1)
q=interfaceRay(a,1.5,1)
observe(R,r.R)
observe(T,r.T)
observe(angle,r.angle)
observe(back,s.angle)
observe(exit,q.T)
observe(I,transmit(1,2,3))`)
 near(run().R,.04)
 near(run().I,Math.exp(-6))
 for(const a of [-1,-.4,0,.4,1]){
 const r=run(0,{a})
 near(r.T+r.R,1);near(r.back,a);near(Math.sin(r.angle)*1.5,Math.sin(a))
 if(Math.abs(a)> .8)near(r.exit,0)
 }
})
const sample=source=>sdk.sampleDrawing('model();'+source,0).observations.objects
test('closed basin conserves volume and impermeable partitions separate waves',()=>{
 const run=(nu,time,initial)=>sample(`box(-1,1,-1,1,-1,1,16);B=basin(${initial},abs(x)-.1,.4,${nu},${time});show(B)`).B
 const rest=run(.01,1,'0')
 near(rest.energy,0);near(rest.maxPressure,3924)
 const dry=run(0,0,'(abs(x)-x)*.01')
 const ideal=run(0,1,'(abs(x)-x)*.01')
 const viscous=run(.02,1,'(abs(x)-x)*.01')
 for(const r of [ideal,viscous]){
 near(r.volume,dry.volume)
 assert(r.faces.length>0)
 for(const [x,y,z] of r.faces.flat())if(x>0)near(z,0)
 }
 assert(viscous.energy<ideal.energy)
 assert.throws(()=>run(-1,1,'0'),/viscosity/)
 assert.throws(()=>run(.01,1,'-1'),/small/)
})
test('placed implicit solids stay editable before meshing and cutting',()=>{
 for(const r of [.22,.35]){
 const obj=sample(`box(-2,2,-2,2,-2,2,16);B=roundedBox(2,2,1,.1);D=solid(x^2+y^2-${r}^2);H=placeField(D,.3,0,0,0);G=difference(B,H);show(G)`)
 const p=obj.G.faces.flat()
 assert(p.length>100)
 assert(p.some(([x,y,z])=>Math.abs(z)<.25&&Math.abs(Math.hypot(x-.3,y)-r)<.04))
 assert(p.every(([x,y,z])=>Math.abs(x)<=1.001&&Math.abs(y)<=1.001&&Math.abs(z)<=.501))
 }
 assert.throws(()=>sample('B=roundedBox(2,2,1,.7);show(B)'),/radius/)
})
test('a damped follower preserves its initial position and settles after a step',()=>{
 const source='program(6);x=input(0,-2,2);y=follow(x,6,.35);observe(position,y)'
 const q=sdk.compileProgram(source)
 near(q(0,{x:1}).position,0)
 assert(q(.55,{x:1}).position>1.2)
 near(q(6,{x:-1}).position,-1,.00001)
 near(q(0,{x:-2}).position,0)
 assert.throws(()=>sdk.compileProgram(source.replace('.35','-1')),/follow/)
})
test('nested contours extrude with holes independent of winding',()=>{
 const m=sample('A=sites(-2,-2,2,-2,2,2,-2,2);B=sites(-1,-1,1,-1,1,1,-1,1);E=extrudeProfile(3,A,B);show(E)').E
 near(m.volume,36)
 for(const face of m.faces)assert(face.length>=3&&face.length<=4)
 assert.throws(()=>sample('A=sites(0,0,1,1,0,1,1,0);E=extrudeProfile(3,A);show(E)'),/cross/)
})
const source=id=>require('node:fs').readFileSync(__dirname+'/examples/scenes/'+id+'.dd','utf8')
test('an impulse tilts the free surface and the two damping envelopes diverge',()=>{
 const tank=sdk.compileProgram(source('inertial-tank'))
 near(tank().amplitude,0)
 assert(tank(0,{x:80}).amplitude>0)
 assert(tank(1,{x:80}).amplitude<0)
 const basin=sdk.compileProgram(source('damped-basin'))
 near(basin().first,basin().second)
 assert(basin(4).second<basin(4).first*.2)
 const ripple=sdk.compileProgram(source('ripple-light'))
 near(ripple(0).elevation,21)
 near(ripple(ripple.seconds/2).elevation,-21)
})
test('visible spectrum separates and a translating emitter preserves the shadow width',()=>{
 const prism=sdk.compileProgram(source('../atelier/waves/glass-spectrum'))
 for(let i=0;i<=40;i++){
  const {red:redExit,violet:blueExit}=prism(0,{sourceY:290+148*i/40})
  assert(blueExit>redExit&&blueExit<Math.PI/2)
 }
 const shade=sdk.compileProgram(source('penumbra'))
 for(const x of [290,360,430])near(shade(0,{x}).umbra,154+62*148/149)
})
test('reusable plate profiles have five holes and the expected sampled area',()=>{
 const m=sdk.sampleDrawing(source('bored-hub'),0).observations.objects.M
 assert.equal(m.extrusion.contours.length,6)
 const area=2.94*2.1-2*.17**2-48*Math.sin(Math.PI/48)*(.51**2+4*.205**2)
 near(m.volume,area*.46)
})
test('animated finishes survive frame compaction and editable export',()=>{
 for(const id of ['bored-hub','breakwater']){
  const {manifest,artifact}=sdk.createRevision(source(id),{format:'animated-svg',theme:'dark'})
  assert.match(artifact,/dd-shade-palette/)
  assert.match(artifact,/fill:url\(#finish-/)
  if(id==='bored-hub')assert.match(artifact,/fill-rule:evenodd/)
  assert.equal(sdk.recoverRevision(sdk.shareRevision(manifest,artifact)).artifact,artifact)
 }
})
