'use strict'
// node checks/atelier-waves.cjs [--browser]
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const sdk=require('../sdk')
const base=__dirname+'/../sdk/examples/atelier/waves/'
const catalog=require(base+'catalog.json')
const sources=Object.fromEntries(catalog.map(({id,sourceFile})=>[id,fs.readFileSync(base+sourceFile,'utf8')]))
const program=id=>sdk.compileProgram(sources[id])
const close=(actual,expected,tol=1e-8)=>assert(Math.abs(actual-expected)<tol,actual+' vs '+expected)

test('polarization has constant amplitude at both circular limits and passes through linear',()=>{
 const field=program('polarization')
 for(const ellipticity of [-1,-.5,0,.4,1]){
  const a=field(0,{ellipticity})
  close(a.minor,ellipticity*a.major)
  for(const time of [0,.5,1.3,2.1,3.8,5]){
   const {Ey,Ez,major,minor}=field(time,{ellipticity})
   if(ellipticity===0)close(Ez,0)
   else close(Math.hypot(Ey/major,Ez/minor),1)
   if(Math.abs(ellipticity)===1)close(Math.hypot(Ey,Ez),major)
  }
  const b=field(1.25,{ellipticity})
  close(a.Ez*b.Ey-b.Ez*a.Ey,a.major*a.minor,1e-6)
 }
})

test('the cone is tangent to the moving circles and the forward wavelength vanishes at Mach one',()=>{
 const run=program('sound-barrier')
 for(const mach of [.3,.8,1,1.01,1.75,2.46]){
  const a=run(0,{mach}),b=run(2.4,{mach})
  close(a.mach,mach)
  close(b.radius-a.radius,39)
  close((b.center+b.radius)-(a.center+a.radius),39*(1-a.mach))
  assert.equal(a.active,Number(mach>1))
  if(a.active)close((432-a.center)*a.coneSine,a.radius)
 }
})

test('both faces of the prism obey Snell’s law and the exit points lie on the second face',()=>{
 const prism=program('glass-spectrum')
 for(const y of [290,306,330,375,438]){
  const r=prism(0,{sourceY:y})
  assert(r.violet>r.red)
  const half=Math.PI/6
  close(r.incidence,half+Math.atan((y-245)/167))
  for(const [color,wavelength] of [['red',.7],['violet',.4]]){
   const n=1.55+.018/wavelength**2,span=r[color+'Span']
   const slope=(span-218)*Math.sqrt(3)/span
   close(n*Math.sin(half-Math.atan(slope)),Math.sin(r.incidence))
   close(n*Math.sin(half+Math.atan(slope)),Math.sin(r[color]+half))
  }
 }
})

test('the angular plot agrees with a direct sum over four finite apertures at 30 degrees',()=>{
 const grating=program('four-slits')
 for(const spacing of [47,54,72,92,108,124]){
  const a=grating(0,{spacing})
  close(a.central,1)
  close(a.separation,spacing)
  close(a.order*a.separation,36)
  const N=512
  let real=0,imag=0
  for(let j=0;j<4;j++)for(let i=0;i<N;i++){
   const height=(j-1.5)*a.separation+a.width*((i+.5)/N-.5)
   const phase=2*Math.PI*height*.5/36
   real+=Math.cos(phase)
   imag+=Math.sin(phase)
  }
  close(a.side,(real*real+imag*imag)/(4*N)**2,2e-6)
 }
})

test('dielectric boundary conserves power, including just above and below critical incidence',()=>{
 const setup=program('critical-angle')
 const threshold=Math.asin(2/3)
 for(const angle of [.38,.66,threshold-1e-5,threshold+1e-5,1.21]){
  const a=setup(0,{incidenceAngle:angle})
  close(a.reflectance+a.transmittance,1)
  assert.equal(a.tir,Number(angle>threshold))
  if(a.tir)close(a.reflectance,1)
  else{
   const theta=Math.asin(1.5*Math.sin(angle))
   close(a.transmitted,Math.sin(theta))
   close(a.reflectance,(Math.sin(angle-theta)/Math.sin(angle+theta))**2)
  }
 }
})

test('the same bench asset handles equal media, normal incidence and Brewster incidence',()=>{
 const run=sdk.compileProgram('program();load(bench);s=input(0,-1,1);n=input(1.5,1,2);F=fresnel(s,1,n);observe(rs,F.Rs);observe(rp,F.Rp)')
 close(run().rs,.04)
 close(run().rp,.04)
 for(const s of [-1,-.4,0,.4,1]){
  close(run(0,{s,n:1}).rs,0)
  close(run(0,{s,n:1}).rp,0)
 }
 close(run(0,{s:Math.sin(Math.atan(1.5))}).rp,0)
})

test('phase markers preserve optical path across a change of medium',()=>{
 const source=`scene(300,120,2)
load(bench)
P=point(10,30)
Q=point(90,90)
R=point(180,90)
a=train(P,Q,1.5,50,t/duration,#ffffee,1)
b=train(Q,R,1,50,a.phaseOut,#ffffee,1)
observe(exit,b.phaseOut)`
 const run=sdk.compileProgram(source)
 for(const t of [0,.5,1.7,2])close(run(t).exit,t/2-(150+90)/50)
})

test('distance to both emitters gives cancellation on the hyperbolas and reinforcement on the central crest',()=>{
 const run=program('twin-ripples')
 for(const spacing of [80,96,160,194,224,256])for(const time of [0,.1,.6,1.2,2.3]){
  const a=run(time,{spacing}),c=spacing/2
  close(a.separation,2*c)
  const wave=r=>Math.cos(2*Math.PI*(r/a.wavelength-time/2.4))
  const left=Math.hypot(a.nodeX+c,a.nodeY),right=Math.hypot(a.nodeX-c,a.nodeY)
  close(left-right,a.wavelength/2)
  close(wave(left)+wave(right),0)
  close(wave(Math.hypot(c,a.crestY)),1)
 }
})

test('the analyzer projects the field and the measured intensity is its time-averaged square',()=>{
 const run=program('analyzer')
 for(const a of [-2.9,-Math.PI/2,0,.33,Math.PI/4,.99,Math.PI/2,Math.PI,-4.24,-6.2]){
  const {amplitude,intensity,fieldX,fieldY}=run(0,{axisAngle:a})
  close(amplitude,Math.cos(a))
  close(intensity+run(0,{axisAngle:a+Math.PI/2}).intensity,1)
  close(fieldX*Math.cos(a)+fieldY*Math.sin(a),0)
  close((fieldY+143)*Math.cos(a)-fieldX*Math.sin(a),0)
  close(run(0,{axisAngle:a+Math.PI}).fieldX,fieldX)
  let square=0
  for(let i=0;i<32;i++)square+=run(i*4.2/32,{axisAngle:a}).instant**2
  close(intensity,2*square/32)
 }
})

test('both spherical contacts, refracted angles and the change from real to virtual satisfy geometric optics',()=>{
 const run=program('spherical-lens')
 for(let x=40;x<=260;x+=4){
  const r=run(0,{sourceX:x})
  assert.equal(r.validRays,51)
  const {firstX:a,firstY:b,secondX:c,secondY:d}=r
  close(Math.hypot(a-536,b-270),240)
  close(Math.hypot(c-194,d-270),240)
  const firstNormal=Math.atan2(270-b,536-a)
  const secondNormal=Math.atan2(d-270,c-194)
  const glass=Math.atan2(d-b,c-a)
  close(Math.atan2(b-270,a-x),.255)
  close(Math.sin(.255-firstNormal),2.1*Math.sin(glass-firstNormal))
  close(Math.sin(Math.atan(r.slope)-secondNormal),2.1*Math.sin(glass-secondNormal))
  const intersection=c-(d-270)/r.slope
  close(1/(intersection-c),r.vergence)
  assert.equal(r.virtual,Number(intersection<c))
  if(r.visible>0)assert(intersection>0&&intersection<720)
 }
 assert.equal(run(0,{sourceX:40}).virtual,0)
 assert.equal(run(0,{sourceX:250}).virtual,1)
 assert.equal(run(0,{sourceX:250}).visible,1)
 // Seek to the collimated case where the intersection goes to infinity.
 let lo=40,hi=250
 for(let j=0;j<40;j++){
  const x=(lo+hi)/2
  if(run(0,{sourceX:x}).virtual)hi=x
  else lo=x
 }
 const parallel=run(0,{sourceX:hi})
 close(parallel.vergence,0)
 assert.equal(parallel.visible,0)
})

test('a spherical interface rejects a missed circle and a trapped internal ray',()=>{
 const run=sdk.compileProgram(`program()
load(bench)
P=point(0,0)
d=point(1,0)
C=point(0,8)
hit=sphereStep(P,d,C,10,1,1.1,1)
miss=sphereStep(P,d,point(10,11),10,1,1.5,-1)
trapped=sphereStep(P,d,C,10,1.5,1,1)
observe(valid,hit.valid)
observe(distance,hit.distance)
observe(gap,miss.valid)
observe(tir,trapped.valid)`)
 assert.deepEqual(run(),{valid:1,distance:6,gap:0,tir:0})
})

test('every study rebuilds and the public sampler matches the standalone query at several phases',()=>{
 assert.equal(Object.keys(sources).length,catalog.length)
 for(const [id,source] of Object.entries(sources)){
  const revision=sdk.createRevision(source,{theme:'dark',format:'interactive-svg'})
  const portable=sdk.shareRevision(revision.manifest,revision.artifact)
  const restored=sdk.recoverRevision(portable)
  assert.equal(restored.manifest.source.input,source)
  assert(sdk.rebuildRevision(restored.manifest).artifact===revision.artifact,id)
  for(const format of ['static-svg','animated-svg']){
   const {artifact}=sdk.createRevision(source,{theme:'dark',format})
   assert.doesNotMatch(artifact,/<script|NaN|Infinity|undefined/)
   assert.equal(artifact.includes('<animate '),format==='animated-svg')
  }
  const sample=sdk.compileSampler(source),run=program(id)
  for(const phase of [0,.23,.5,.89,1]){
   const frame=sample(phase)
   const expected=run(frame.observations.time)
   assert.deepEqual(Object.keys(frame.observations.signals),Object.keys(expected),id)
   for(const [key,value] of Object.entries(expected))close(frame.observations.signals[key],value)
   assert.doesNotMatch(frame.svg,/NaN|Infinity/)
  }
 }
})

if(process.argv.includes('--browser'))test('offline Chromium supports touch, pointer, Home and motion',async()=>{
 const {chromium}=require('../sdk/node_modules/playwright')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 const dir=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'dd-waves-'))
 try{
  for(const [id,source] of Object.entries(sources)){
   const {artifact}=sdk.createRevision(source,{theme:'dark',format:'interactive-svg'})
   fs.writeFileSync(dir+'/'+id+'.svg',artifact)
  }
  for(const width of [360,720]){
   const touch=width===360
   const errors=[]
   const page=await browser.newPage({offline:true,hasTouch:touch,viewport:{width,height:width*.75}})
   page.on('pageerror',error=>errors.push(String(error)))
   const cdp=await page.context().newCDPSession(page)
   const drawing=()=>page.evaluate(()=>document.querySelector('svg > g').innerHTML)
   const frames=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
   for(const id of Object.keys(sources)){
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.goto(require('node:url').pathToFileURL(dir+'/'+id+'.svg').href)
    await frames()
    const handle=page.locator('[data-control]')
    const point=await handle.evaluate(g=>{
     const node=[...g.querySelectorAll('circle')].find(e=>e.r.baseVal.value>=24&&e.getAttribute('opacity')==='0')
     const p=new DOMPoint(node.cx.baseVal.value,node.cy.baseVal.value).matrixTransform(node.getScreenCTM())
     return {x:p.x,y:p.y,axis:g.dataset.axis}
    })
    const start=await drawing()
    const delta=width/12
    const to={x:point.x-(point.axis==='x'?delta:0),y:point.y+(point.axis==='x'?0:delta)}
    if(touch){
     for(const [type,touchPoints] of [['touchStart',[{x:point.x,y:point.y}]],['touchMove',[to]],['touchEnd',[]]]){
      await cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
     }
    }else{
     await page.mouse.move(point.x,point.y)
     await page.mouse.down()
     await page.mouse.move(to.x,to.y,{steps:4})
     await page.mouse.up()
    }
    await frames()
    assert(start!==await drawing(),id+' drag '+width)
    await page.locator('svg').first().focus()
    await page.keyboard.press('Home')
    await frames()
    assert(start===await drawing(),id+' restore '+width)
    if(!touch){
     const read=async()=>Number(await handle.getAttribute('aria-valuenow'))
     const baseline=await read()
     await handle.focus()
     await page.keyboard.press('ArrowRight')
     await frames()
     assert(await read()>baseline,id+' keyboard')
     await page.keyboard.press('Home')
     await frames()
     assert.equal(await read(),baseline)
    }
    await page.emulateMedia({reducedMotion:'no-preference'})
    await page.reload()
    const initial=await drawing()
    await frames()
    assert(initial!==await drawing(),id+' motion '+width)
   }
   assert.deepEqual(errors,[])
   await page.close()
  }
 }finally{
  await browser.close()
  fs.rmSync(dir,{recursive:true})
 }
})
