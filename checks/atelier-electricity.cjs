'use strict'
// node checks/atelier-electricity.cjs [--browser]
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const sdk=require('../sdk')
const dir=__dirname+'/../sdk/examples/atelier/electricity/'
const sources=Object.fromEntries(require(dir+'catalog.json').map(({id,sourceFile})=>[id,readFileSync(dir+sourceFile,'utf8')]))
const interactive={format:'interactive-svg',theme:'dark'}
const near=(x,y,tolerance=1e-8)=>assert.ok(Math.abs(x-y)<tolerance,x+' versus '+y)

test('both scenes recover and render in all three formats',()=>{
 for(const source of Object.values(sources)){
  const drawing=sdk.createRevision(source,interactive)
  const copy=sdk.recoverRevision(sdk.shareRevision(drawing.manifest,drawing.artifact))
  assert.equal(copy.manifest.source.input,source)
  assert.ok(drawing.artifact===sdk.rebuildRevision(copy.manifest).artifact)
  const frame=sdk.compileSampler(source)(0)
  assert.deepEqual(frame.observations.signals,sdk.compileProgram(source)(0))
  for(const format of ['static-svg','animated-svg']){
   const {svg}=sdk.generateDiagram(source,{format,theme:'dark'})
   assert.doesNotMatch(svg,/NaN|Infinity|undefined|<script/)
  }
 }
})

test('field arcs run from positive to negative and meet the bisector normally',()=>{
 // Rotate the pair away from either scene axis. A fixed horizontal or vertical
 // construction would pass an axis-aligned test.
 const run=sdk.compileProgram(`program()
load(electro)
a=input(0,-3,3)
f=input(1,0,2)
A=point(12,48)
B=point(67,-34)
P=fieldPoint(A,B,a,f)
observe(position,P)
observe(E,pairField(P,A,B))
observe(ratio,wireRatio(P,A,B))`)
 const at=(a,f)=>run(0,{a,f})
 for(const a of [-3,-2.1,-.01,0,.7,1.8,3]){
  const mid=at(a,1)
  near(mid.ratio,1)
  near(mid.E[0]*82+mid.E[1]*55,0)
  for(const f of [.01,.25,.7,1,1.2,1.85,1.99]){
   const {position:[x,y],E:[u,v]}=at(a,f)
   const [x0,y0]=at(a,f-.00001).position,[x1,y1]=at(a,f+.00001).position
   near((x1-x0)*v-(y1-y0)*u,0)
   assert.ok((x1-x0)*u+(y1-y0)*v>0)
   const potential=(p,q)=>Math.log(Math.hypot(p-67,q+34)/Math.hypot(p-12,q-48))
   const d=.00001
   near(u,(potential(x-d,y)-potential(x+d,y))/(2*d))
   near(v,(potential(x,y-d)-potential(x,y+d))/(2*d))
  }
 }
})

test('the field stays normal on a level set and has the correct peak and minimum',()=>{
 for(const k of [.275,.32]){
  const run=sdk.compileProgram(sources.equipotential.replace('k=.275','k='+k))
  const lengths=[]
  for(let i=0;i<180;i++){
   const a=2*Math.PI*i/180
   const {x,y,Ex,Ey,ratio,tangent}=run(0,{a})
   const ra=Math.hypot(x-184,y-257),rb=Math.hypot(x-416,y-257)
   near(ra/rb,k)
   near(ratio,1/k)
   near(tangent,0)
   near(Ex*Math.sin(a)-Ey*Math.cos(a),0)
   assert.ok(Ex*Math.cos(a)+Ey*Math.sin(a)>0)
   lengths.push(Math.hypot(Ex,Ey))
  }
  near(Math.max(...lengths),(1+k)**2/(232*k))
  near(Math.min(...lengths),(1-k)**2/(232*k))
 }
})

test('the plane is grounded and the strip contains half the induced charge',()=>{
 const run=sdk.compileProgram(sources['grounded-plane'])
 for(let y=86;y<=218;y+=3){
  const {height:h,centerDensity,shoulder,outer,surfaceRatio,captured}=run(0,{y})
  near(h,316-y)
  near(surfaceRatio,1)
  near(centerDensity,-1/(Math.PI*h))
  near(shoulder,centerDensity/2)
  near(outer,-h/(Math.PI*(240**2+h**2)))
  // The drawing integrates its plotted values with 64 trapezoids.
  near(captured,-.5,.00003)
 }
})

if(process.argv.includes('--browser'))test('offline gestures update the arrow and the width of the strip, then Home restores both',async()=>{
 const {chromium}=require('../sdk/node_modules/playwright')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 const errors=[]
 try{
  for(const width of [340,680]){
   const touch=width===340
   const page=await browser.newPage({offline:true,viewport:{width,height:width},hasTouch:touch,reducedMotion:'reduce'})
   page.on('pageerror',e=>errors.push(e.message))
   const session=await page.context().newCDPSession(page)
   const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   for(const [id,source] of Object.entries(sources)){
    const {svg}=sdk.generateDiagram(source,interactive)
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
    const probe=id==='equipotential'
    const handle=page.locator('[data-control] circle').first()
    const center=()=>handle.evaluate(el=>{
     const p=new DOMPoint(el.cx.baseVal.value,el.cy.baseVal.value).matrixTransform(el.getScreenCTM())
     return {x:p.x,y:p.y}
    })
    const initial=await center()
    const run=sdk.compileProgram(source)
    for(const input of probe?[{a:.44},{a:1.75},{a:3.1}]:[{y:218},{y:86}]){
     const result=run(0,input)
     const from=await center()
     const to=await page.evaluate(([x,y])=>{
      const p=new DOMPoint(x,y).matrixTransform(document.documentElement.getScreenCTM())
      return {x:p.x,y:p.y}
     },probe?[result.x,result.y]:[300,input.y])
     if(touch){
      for(const [type,touchPoints] of [['touchStart',[from]],['touchMove',[to]],['touchEnd',[]]]){
       await session.send('Input.dispatchTouchEvent',{type,touchPoints})
       await frame()
      }
     }else{
      await page.mouse.move(from.x,from.y)
      await page.mouse.down()
      await page.mouse.move(to.x,to.y,{steps:8})
      await page.mouse.up()
     }
     await frame()
     const moved=await center()
     assert.ok(Math.hypot(moved.x-to.x,moved.y-to.y)<2,id+' missed target at '+width)
     if(probe){
      const tip=await page.locator('path[fill="#9cfff0"]').evaluate(el=>{
       const p=el.getPointAtLength(0).matrixTransform(el.getScreenCTM())
       return {x:p.x,y:p.y}
      })
      near(tip.x-moved.x,4430*result.Ex*width/568,2)
      near(tip.y-moved.y,4430*result.Ey*width/568,2)
     }else{
      const ends=await page.locator('circle[fill="#ffd186"]').evaluateAll(els=>els.map(el=>el.cx.baseVal.value))
      near(ends[1]-ends[0],2*result.height,3)
     }
    }
    await page.locator('svg').first().focus()
    await page.keyboard.press('Home')
    await frame()
    assert.deepEqual(await center(),initial)
   }
   await page.close()
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
