'use strict'
// node checks/atelier-fields.cjs [--browser]
const assert=require('node:assert/strict')
const {test}=require('node:test')
const {readFileSync}=require('node:fs')
const sdk=require('../sdk')
const base=__dirname+'/../sdk/examples/atelier/fields/'
const catalog=require(base+'catalog.json')
const sources=Object.fromEntries(catalog.map(({id,sourceFile})=>[id,readFileSync(base+sourceFile,'utf8')]))
const interactive={format:'interactive-svg',theme:'dark'}
const near=(a,b,tolerance=1e-7)=>assert.ok(Math.abs(a-b)<tolerance,a+' versus '+b)

test('each field obeys the inverse square law and their sum is the gradient of minus the potential',()=>{
 const run=sdk.compileProgram(sources['adding-fields'])
 for(const left of [76,139,202])for(const right of [490,504,641]){
  const r=(x,y)=>Math.hypot(x-left,y-389)
  const s=(x,y)=>Math.hypot(x-right,y-389)
  const potential=(x,y)=>6000000*(1/r(x,y)-1/s(x,y))
  for(let i=0;i<=64;i++){
   const a=run(i/8,{left,right}),x=a.probeX,y=a.probeY,h=.001
   near(Math.hypot(a.outwardX,a.outwardY),6000000/r(x,y)**2)
   near(Math.hypot(a.inwardX,a.inwardY),6000000/s(x,y)**2)
   near(a.outwardX+a.inwardX,a.sumFieldX)
   near(a.outwardY+a.inwardY,a.sumFieldY)
   near(a.sumFieldX,(potential(x-h,y)-potential(x+h,y))/(2*h))
   near(a.sumFieldY,(potential(x,y-h)-potential(x,y+h))/(2*h))
  }
 }
 near(run(0,{left:120,right:504}).sumFieldY,0)
})

test('the dipole field is tangent to the meridian and scales as the inverse cube at a fixed angle',()=>{
 const run=sdk.compileProgram(sources.dipole)
 for(const angle of [-6.28,-Math.PI/2,-.4,0,Math.PI,5.51])for(let i=0;i<=128;i++){
  const t=i/16,inputs={angle}
  const {x,y,momentX:u,momentY:v,Bx,By}=run(t,inputs)
  near(u,Math.cos(angle))
  near(v,Math.sin(angle))
  const r=Math.hypot(x,y),c=(x*u+y*v)/r
  near(r,180*(1-c*c))
  // Check radial and angular components in the rotated basis.
  const scale=40*(180/r)**3
  near((x*Bx+y*By)/r,2*c*scale)
  near((x*By-y*Bx)/r,Math.sqrt(1-c*c)*scale)
  if(i>0&&i<128){
   const before=run(t-.001,inputs),after=run(t+.001,inputs)
   const dx=after.x-before.x,dy=after.y-before.y
   near((dx*By-dy*Bx)/Math.hypot(Bx,By),0)
  }
 }
})

test('right hand rule and equal opposite forces hold through reversal and at zero current',()=>{
 const run=sdk.compileProgram(sources['parallel-wires'])
 for(const gap of [148,154,168,190,208,222]){
  for(let i=0;i<=96;i++){
   const a=run(i/12,{gap})
   near(a.separation,gap)
   near(a.fieldAtRight*gap,9830)
   near(a.fieldAtLeft*gap,-9830*a.current)
   near(a.forceLeft,-a.fieldAtLeft)
   near(a.forceRight,-a.current*a.fieldAtRight)
   near(a.forceLeft+a.forceRight,0)
  }
  near(run(2,{gap}).forceLeft,-run(6,{gap}).forceLeft)
  near(run(4,{gap}).forceLeft,0)
 }
})

test('emf equals minus the flux derivative and mechanical work supplies Joule heating',()=>{
 const run=sdk.compileProgram(sources['motional-emf'])
 for(let i=1;i<280;i++){
  const t=7*i/280,h=.0001
  const p=run(t),before=run(t-h),after=run(t+h)
  near(p.area,246*(p.position-89))
  near(p.flux,-p.area*p.field)
  near(p.velocity,(after.position-before.position)/(2*h),1e-6)
  near(p.emf,(before.flux-after.flux)/(2*h),1e-6)
  near(p.heat,2*p.current**2)
  near(-p.force*p.velocity,p.heat)
 }
 near(run(3.5).heat,0)
 near(run(0).heat,0)
})

test('every study survives sharing and export, with matching samples on both sides of the loop',()=>{
 assert.equal(catalog.length,Object.keys(sources).length)
 for(const [id,source] of Object.entries(sources)){
  const drawing=sdk.createRevision(source,interactive)
  const restored=sdk.recoverRevision(sdk.shareRevision(drawing.manifest,drawing.artifact))
  assert.equal(restored.manifest.source.input,source)
  assert.ok(drawing.artifact===sdk.rebuildRevision(restored.manifest).artifact,id)
  for(const format of ['static-svg','animated-svg']){
   const {artifact}=sdk.createRevision(source,{...interactive,format})
   assert.doesNotMatch(artifact,/<script|NaN|Infinity|undefined/)
   assert.equal(artifact.includes('<animate '),format==='animated-svg')
  }
  const sample=sdk.compileSampler(source),run=sdk.compileProgram(source)
  for(const p of [0,.5,.75,.05,1]){
   const {svg,observations:{time,signals}}=sample(p)
   const expected=run(p===1?0:time)
   assert.doesNotMatch(svg,/NaN|Infinity|undefined/)
   for(const [key,value] of Object.entries(expected))near(signals[key],value)
  }
 }
})

if(process.argv.includes('--browser'))test('offline touch and pointer gestures track the controls and Home restores the pose',async()=>{
 const {chromium}=require('../sdk/node_modules/playwright')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 const drags={
  'adding-fields':[['[data-control="0"] circle',58,0],['[data-control="1"] circle',118,0]],
  dipole:[['[data-axis="angle"] circle',59*(Math.cos(1.4)-Math.cos(-.52)),59*(Math.sin(1.4)-Math.sin(-.52))]],
  'parallel-wires':[['[data-control="0"] rect',-26,-26*.31*Math.tan(.51)]],
  'motional-emf':[['[data-span] rect',-132,0]]
 }
 try{
  for(const width of [352,720]){
   const touch=width===352
   const page=await browser.newPage({offline:true,hasTouch:touch,reducedMotion:'reduce',viewport:{width,height:width*.75}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   const cdp=await page.context().newCDPSession(page)
   const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   const drawing=()=>page.evaluate(()=>document.querySelector('svg > g').innerHTML)
   for(const [id,targets] of Object.entries(drags)){
    const {artifact}=sdk.createRevision(sources[id],interactive)
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'))
    const scale=await page.evaluate(()=>document.documentElement.getScreenCTM().a)
    for(const [selector,dx,dy] of targets){
     const center=async()=>{
      const b=await page.locator(selector).first().boundingBox()
      return [b.x+b.width/2,b.y+b.height/2]
     }
     const [x,y]=await center(),u=x+dx*scale,v=y+dy*scale
     if(touch){
      for(const [type,points] of [['touchStart',[{x,y}]],['touchMove',[{x:u,y:v}]],['touchEnd',[]]]){
       await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
       await frame()
      }
     }else{
      await page.mouse.move(x,y)
      await page.mouse.down()
      await page.mouse.move(u,v,{steps:5})
      await page.mouse.up()
     }
     await frame()
     const [a,b]=await center()
     assert.ok(Math.hypot(a-u,b-v)<2,id+' missed '+selector+' at '+width)
     await page.locator('svg').first().focus()
     await page.keyboard.press('Home')
     await frame()
     const [X,Y]=await center()
     assert.ok(Math.hypot(X-x,Y-y)<.1,id+' Home')
    }
    await page.emulateMedia({reducedMotion:'no-preference'})
    await page.reload()
    const initial=await drawing()
    await frame()
    assert.ok(initial!==await drawing(),id+' clock')
   }
   assert.deepEqual(errors,[])
   await page.close()
  }
 }finally{await browser.close()}
})
