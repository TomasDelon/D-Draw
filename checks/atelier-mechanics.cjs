'use strict'
// node checks/atelier-mechanics.cjs [--browser]
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {test}=require('node:test')
const sdk=require('../sdk/index.cjs')
const directory=__dirname+'/../sdk/examples/atelier/mechanics/'
const catalog=require(directory+'catalog.json')
const sources=Object.fromEntries(catalog.map(({id,sourceFile})=>[id,readFileSync(directory+sourceFile,'utf8')]))
const interactive={format:'interactive-svg',theme:'dark'}
const near=(a,b,tolerance=1e-7)=>assert.ok(Math.abs(a-b)<tolerance,a+' versus '+b)

test('mechanical drawings recover, rebuild and seek independently of the clock',()=>{
 for(const source of Object.values(sources)){
  const drawing=sdk.createRevision(source,interactive)
  const restored=sdk.recoverRevision(sdk.shareRevision(drawing.manifest,drawing.artifact))
  assert.equal(restored.manifest.source.input,source)
  assert.ok(drawing.artifact===sdk.rebuildRevision(restored.manifest).artifact)
  for(const format of ['static-svg','animated-svg']){
   const {artifact}=sdk.createRevision(source,{...interactive,format})
   assert.doesNotMatch(artifact,/<script|NaN|Infinity|undefined/)
  }
  const sample=sdk.compileSampler(source)
  const run=sdk.compileProgram(source)
  const initial=sample(0)
  const end=sample(1).observations.signals
  for(const [key,value] of Object.entries(initial.observations.signals))near(end[key],value)
  for(const phase of [.97,.5,.75,.11,0,.25,.5,.03]){
   const {svg,observations:{time,signals}}=sample(phase)
   assert.doesNotMatch(svg,/NaN|Infinity|undefined/)
   const values=run(time)
   for(const [key,value] of Object.entries(signals))near(values[key],value)
  }
  assert.ok(initial.svg===sample(0).svg)
 }
})

test('fixed rope length, both surface velocities and the accelerating hoist load',()=>{
 const run=sdk.compileProgram(sources['travelling-pulley'])
 const dt=.005
 for(let i=1;i<240;i++){
  const t=6*i/240
  const {load,grip,movingAngle,fixedAngle,weight,tension}=run(t)
  near(2*load+grip,802)
  near(58*movingAngle,load-306)
  near(58*fixedAngle,grip-190)
  // Downward acceleration from the actual load trajectory.
  const acceleration=(run(t+dt).load-2*load+run(t-dt).load)/(dt*dt)
  near(weight-2*tension,weight*acceleration/360,.0001)
 }
})

test('tangent motion on the pinion agrees with rack travel at both travel limits',()=>{
 const source=sources['rack-and-pinion']
 for(const src of [source,source.replace('sweep=2.24','sweep=1.5')]){
  const run=sdk.compileProgram(src)
  for(let i=0;i<=180;i++){
   const {rimX,rimY,rack,pitchRadius,theta}=run(7*i/180)
   near(pitchRadius,120)
   near(Math.hypot(rimX-314,rimY-163),pitchRadius)
   near(Math.atan2(314-rimX,rimY-163),theta)
   near(314-rack,pitchRadius*theta)
  }
 }
})

test('spring extension, momentum and energy agree for the unequal gliders',()=>{
 const run=sdk.compileProgram(sources['twin-gliders'])
 const period=5.5,dt=.001
 const k=(2*Math.PI/period)**2/1.5
 for(let i=1;i<200;i++){
  const t=period*i/200
  const {light,heavy,force,extension}=run(t)
  const before=run(t-dt),after=run(t+dt)
  const v=(after.light-before.light)/(2*dt)
  const u=(after.heavy-before.heavy)/(2*dt)
  near(extension,heavy-light-340)
  near(force,74*extension/138)
  near(light+2*heavy,1268)
  near(v+2*u,0)
  near((v*v+2*u*u+k*extension*extension)/(k*138*138),1,.000001)
 }
})

test('both loads can move independently while the reaction balances their moments',()=>{
 const src=sources['sliding-balance']
 const run=sdk.compileProgram(src)
 for(const left of [84,217,252])for(const right of [496,570,618]){
  const {support}=run(0,{left,right})
  near(support-left,2*(right-support))
  assert.ok(left<support&&support<right)
 }
 const {signals,anchors}=sdk.compileSampler(src)(.2).observations
 near(anchors['U.tip'][0],signals.support)
 near(234-anchors['U.tip'][1],3*53)
})

test('the slider closes a rigid linkage even at the two dead centers',()=>{
 const run=sdk.compileProgram(sources['crank-slider'])
 const dt=.0001
 for(let i=0;i<=240;i++){
  const t=5*i/240
  const {px,py,qx,v}=run(t)
  near(Math.hypot(px-168,py-195),92)
  near(Math.hypot(px-qx,py-195),304)
  if(i>0&&i<240)near((run(t+dt).qx-run(t-dt).qx)/(2*dt),v,.000002)
  if(i%120===0)near(v,0)
 }
})

test('editing the drive period, release extension or rod length changes the same model',()=>{
 const slow=sdk.compileProgram(sources['travelling-pulley'].replace('540,6','540,8'))
 const normal=sdk.compileProgram(sources['travelling-pulley'])
 near(slow(4).load,normal(3).load)
 near(slow(4).tension-53,(normal(3).tension-53)*(6/8)**2)
 const short=sdk.compileProgram(sources['twin-gliders'].replace('a=92','a=64'))
 near(short(0).extension,96)
 near(short(2.75).force,-74*64/92)
 const crank=sdk.compileProgram(sources['crank-slider'].replace('length=304','length=284'))
 const {px,py,qx}=crank(1.25)
 near(Math.hypot(qx-px,195-py),284)
 near(crank(2.5).qx-crank(0).qx,184)
})

test('a rotated dimension and force use their own reference points',()=>{
 const source='scene(400,300,1)\nload(rig)\nP=point(45,50)\nQ=point(165,210)\n'+
  'D=dimension(P,Q,50,#fafafa,"L",point(0,-20))\nV=vectorAt(Q,40,-30,#ffeedd)'
 const {anchors}=sdk.compileSampler(source)(0).observations
 near(anchors['D.mid'][0],65)
 near(anchors['D.mid'][1],160)
 assert.deepEqual(anchors['V.tip'],[205,180])
})

test('the phase point follows an independent integration of the nonlinear pendulum',()=>{
 const run=sdk.compileProgram(sources['pendulum-portrait'])
 const steps=4096,omega=1.6
 const acceleration=x=>-omega*omega*Math.sin(x)
 let maxAngle=0,maxSpeed=0,maxRelativeEnergy=0
 for(const A of [.52,.82,1.14,Math.PI/2,1.86,2.16,2.38]){
  const h=run(0,{A}).period/steps
  let x=A,v=0
  const energy=omega**2*(1-Math.cos(A))
  for(let i=0;i<=steps;i++){
   if(i%8===0){
    const p=run(6*i/steps,{A})
    near(p.plotX,622+71*p.theta)
    near(p.plotY,201-44*p.rate)
    near(p.bobX,209+153*Math.sin(p.theta))
    near(p.bobY,168+153*Math.cos(p.theta))
    maxAngle=Math.max(maxAngle,Math.abs(p.theta-x))
    maxSpeed=Math.max(maxSpeed,Math.abs(p.rate-v))
    maxRelativeEnergy=Math.max(maxRelativeEnergy,Math.abs(p.energy/energy-1))
   }
   const a=acceleration(x),v2=v+h*a/2
   const b=acceleration(x+h*v/2),v3=v+h*b/2
   const c=acceleration(x+h*v2/2),v4=v+h*c
   const d=acceleration(x+h*v3)
   x+=h*(v+2*v2+2*v3+v4)/6
   v+=h*(a+2*b+2*c+d)/6
  }
 }
 console.log({maxAngle,maxSpeed,maxRelativeEnergy})
 assert.ok(maxAngle<1e-6&&maxSpeed<1e-6)
 assert.ok(maxRelativeEnergy<1e-9)
})

test('normal modes exchange energy while the stacked chart accounts for all three springs',()=>{
 // Inspect the same sampled columns used to paint the two boundaries.
 const source=sources['coupled-energy']+'\nobserve(boundA,at(S.upper,252*phase))\nobserve(boundB,at(S.lower,252*phase))'
 const run=sdk.compileProgram(source),dt=.0001
 const k=(5*Math.PI/6)**2,c=(Math.PI**2-k)/2
 let maxEnergy=0,maxPixelError=0
 for(const b of [-57,-40,0,26,57]){
  for(let i=0;i<=504;i++){
   const t=12*i/504
   const p=run(t,{b})
   const {top:x,bottom:y,topRate:v,bottomRate:u,total:E}=p
   const first=(k*x*x+v*v)/2,second=(k*y*y+u*u)/2,middle=c*(x-y)**2/2
   near(first,p.topEnergy)
   near(second,p.bottomEnergy)
   near(middle,p.couplingEnergy)
   maxEnergy=Math.max(maxEnergy,Math.abs((first+second+middle)/E-1))
   const error=Math.max(Math.abs(p.boundA-125-355*first/E),Math.abs(p.boundB-480+355*second/E))
   maxPixelError=Math.max(maxPixelError,error)
   if(i%2===0)near(error,0,1e-7)
   if(b===57)near(x,y)
   if(b===-57)near(x,-y)
   if(i>0&&i<504&&i%7===0){
    const after=run(t+dt,{b}),before=run(t-dt,{b})
    near((after.topRate-before.topRate)/(2*dt),-k*x+c*(y-x),.00002)
    near((after.bottomRate-before.bottomRate)/(2*dt),-k*y+c*(x-y),.00002)
   }
  }
 }
 near(run(0).top,57)
 near(run(6).bottom,-57)
 near(run(6).top,0)
 console.log({maxEnergy,maxPixelError})
 assert.ok(maxEnergy<1e-9)
 assert.ok(maxPixelError<1)
})

if(process.argv.includes('--browser'))test('offline touch and pointer gestures track the mechanism and Home restores the pose',async()=>{
 const {chromium}=require('../sdk/node_modules/playwright')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 const drags={
  'pendulum-forces':[['[data-axis="angle"] circle',352*(Math.sin(-.36)-Math.sin(.75)),352*(Math.cos(.36)-Math.cos(.75))]],
  'pendulum-portrait':[['[data-axis="angle"] circle',153*(Math.sin(.86)-Math.sin(2.16)),153*(Math.cos(.86)-Math.cos(2.16))]],
  'coupled-energy':[['[data-control="0"] circle',0,56]],
  'travelling-pulley':[['[data-span="224"] rect',0,-86],['[data-span="-112"] rect',0,62]],
  'rack-and-pinion':[['[data-span] circle',99,0]],
  'twin-gliders':[['[data-span="184"] rect',-104,0],['[data-span="-92"] rect',66,0]],
  'sliding-balance':[['[data-control="0"] rect',112,0],['[data-control="1"] rect',-82,0]],
  'crank-slider':[['[data-span] rect',-86,0]]
 }
 try{
  for(const width of [320,720]){
   const touch=width===320
   const page=await browser.newPage({offline:true,hasTouch:touch,reducedMotion:'reduce',viewport:{width,height:760}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   const cdp=await page.context().newCDPSession(page)
   const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   for(const [id,targets] of Object.entries(drags)){
    const {artifact}=sdk.createRevision(sources[id],interactive)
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
   }
   assert.deepEqual(errors,[])
   await page.close()
  }
 }finally{await browser.close()}
})

test('the weight and its tangent component have a common origin and reverse correctly',()=>{
 const query=sdk.compileProgram(sources['pendulum-forces'])
 for(let i=-100;i<=100;i++){
  const a=i/100,{bobX,bobY,footX,footY,weightX,weightY,residual}=query(0,{a})
  near(weightX,bobX);near(weightY,bobY+215)
  near(footX-bobX,-215*Math.sin(a)*Math.cos(a));near(footY-bobY,215*Math.sin(a)**2)
  near(residual,0)
 }
})
test('gear module and rack pitch track changes in tooth count at a fixed reference radius',()=>{
 const input=require('node:fs').readFileSync(__dirname+'/../sdk/examples/atelier/mechanics/rack-and-pinion.dd','utf8')
 for(const teeth of [20,27,36]){
  const s=input.replace('teeth=24','teeth='+teeth)+'\nobserve(circularPitch,pi*module)'
  const q=sdk.compileProgram(s)(3.5)
  near(q.circularPitch*teeth,2*Math.PI*q.pitchRadius)
  near(q.pitchRadius,120)
  const {svg}=sdk.generateDiagram(s,{format:'static-svg',theme:'dark'})
  assert.ok(!/NaN|Infinity/.test(svg))
 }
 assert.throws(()=>sdk.compileProgram(input.replace('teeth=24','teeth=20.25')),/whole teeth/)
})
