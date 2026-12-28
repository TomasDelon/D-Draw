'use strict'
// node checks/atelier-mathematics.cjs [--browser]
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const sdk=require('../sdk')
const dir=__dirname+'/../sdk/examples/atelier/mathematics/'
const sources=Object.fromEntries(require(dir+'catalog.json').map(({id,sourceFile})=>[id,readFileSync(dir+sourceFile,'utf8')]))
const interactive={format:'interactive-svg',theme:'dark'}
const near=(x,y,tol=1e-7)=>assert.ok(Math.abs(x-y)<tol,x+' versus '+y)

test('every construction survives source recovery, sampling and rebuilding',()=>{
 for(const source of Object.values(sources)){
  const drawing=sdk.createRevision(source,interactive)
  const copy=sdk.recoverRevision(sdk.shareRevision(drawing.manifest,drawing.artifact))
  assert.equal(copy.manifest.source.input,source)
  assert.ok(drawing.artifact===sdk.rebuildRevision(copy.manifest).artifact)
  const sample=sdk.compileSampler(source)
  assert.deepEqual(sample(.5).observations.signals,sdk.compileProgram(source)(.5))
  assert.equal(sample(0).svg,sample(1).svg)
  for(const format of ['static-svg','animated-svg']){
   const {svg}=sdk.generateDiagram(source,{format,theme:'dark'})
   assert.doesNotMatch(svg,/NaN|Infinity|undefined|<script/)
  }
 }
})

test('all members pass through S and touch the cardioid at equal radial distance',()=>{
 for(const r of [87,65]){
  const run=sdk.compileProgram(sources['cardioid-family'].replace('r=87','r='+r))
  for(let i=-64;i<=64;i++){
   const a=Math.PI*i/64
   const {centerX:x,centerY:y,contactX:u,contactY:v,radius}=run(0,{a})
   near(Math.hypot(x-260,y-182),r)
   near(Math.hypot(x-260,y-182+r),radius)
   near(Math.hypot(x-u,y-v),radius)
   // Polar equation of the cardioid with its cusp at S.
   near(Math.hypot(u-260,v-182+r),2*r*(1+Math.cos(a)))
   // Its tangent is perpendicular to the member radius at contact.
   const before=run(0,{a:a-.00001}),after=run(0,{a:a+.00001})
   near((u-x)*(after.contactX-before.contactX)+(v-y)*(after.contactY-before.contactY),0)
  }
 }
})

test('the three subtriangles partition the area even at the drag boundary',()=>{
 for(const side of [392,406]){
  const run=sdk.compileProgram(sources['viviani-heights'].replace('side=392','side='+side))
  for(let x=117;x<=323;x+=10.3)for(let y=170;y<=376;y+=10.3){
   if(Math.hypot(x-220,y-273)>103){assert.throws(()=>run(0,{x,y}),/outside handle disk/);continue}
   const {px,py,total,altitude,left,right,bottom}=run(0,{x,y})
   const h=Math.sqrt(3)*side/2
   near(altitude,h)
   near(total,h)
   assert.ok(Math.min(left,right,bottom)>0)
   near(bottom,h+47-py)
   near(left*side,(px-220)*h+(py-47)*side/2)
   near(right*side,(220-px)*h+(py-47)*side/2)
  }
 }
})

test('the center of curvature lies on the normal and on the evolute',()=>{
 for(const b of [145,157]){
  const run=sdk.compileProgram(sources['ellipse-evolute'].replace('b=145','b='+b))
  const a=214,d=a*a-b*b
  for(let i=0;i<128;i++){
   const theta=i*Math.PI/64
   const {x,y,cx,cy,radius}=run(0,{theta})
   const c=(x-264)/a,s=(y-232)/b
   near(c*c+s*s,1)
   near((x-264)*Math.sin(theta),(y-232)*Math.cos(theta))
   near((x-cx)*a*s-(y-cy)*b*c,0)
   near(Math.hypot(x-cx,y-cy),radius)
   near(cx-264,d*c**3/a)
   near(cy-232,-d*s**3/b)
  }
 }
})

test('both tangents meet the circle at right angles and OH times OP equals r squared',()=>{
 for(const r of [152,129]){
  const run=sdk.compileProgram(sources['chord-contact'].replace('r=152','r='+r))
  for(let x=381;x<=531;x+=15)for(let y=149;y<=299;y+=15){
   if(Math.hypot(x-456,y-224)>75){assert.throws(()=>run(0,{x,y}),/outside handle disk/);continue}
   const {ax,ay,bx,by,distance,offset,chord}=run(0,{x,y})
   near(distance,Math.hypot(x-196,y-224))
   near(offset*distance,r*r)
   near(chord,Math.hypot(ax-bx,ay-by))
   for(const [u,v] of [[ax,ay],[bx,by]]){
    near(Math.hypot(u-196,v-224),r)
    near((u-196)*(x-u)+(v-224)*(y-v),0)
   }
  }
 }
})

if(process.argv.includes('--browser'))test('offline gestures move the construction and Home restores both points',async()=>{
 const {chromium}=require('../sdk/node_modules/playwright')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 const targets={
  'orthogonal-split':{a:-.53},
  'cardioid-family':{a:-.42},
  'viviani-heights':{x:185,y:210},
  'ellipse-evolute':{theta:.57},
  'chord-contact':{x:433,y:280}
 }
 const errors=[]
 try{
  for(const width of [350,700]){
   const touch=width===350
   const page=await browser.newPage({offline:true,viewport:{width,height:width},hasTouch:touch,reducedMotion:'reduce'})
   page.on('pageerror',e=>errors.push(e.message))
   const session=await page.context().newCDPSession(page)
   const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
   const center=locator=>locator.evaluate(el=>{
    const p=new DOMPoint(el.cx.baseVal.value,el.cy.baseVal.value).matrixTransform(el.getScreenCTM())
    return {x:p.x,y:p.y}
   })
   for(const [id,source] of Object.entries(sources)){
    const target=targets[id],state=sdk.compileProgram(source)(0,target)
    const {svg}=sdk.generateDiagram(source,interactive)
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
    const handle=page.locator('[data-control] circle').first()
    const dependent=page.locator('circle[data-bind]').first()
    const from=await center(handle),other=await center(dependent)
    const to=await page.evaluate(([u,v])=>{
     const p=new DOMPoint(u,v).matrixTransform(document.documentElement.getScreenCTM())
     return {x:p.x,y:p.y}
    },[state.centerX??state.x??target.x,state.centerY??state.y??target.y])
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
    const moved=await center(handle),changed=await center(dependent)
    assert.ok(Math.hypot(moved.x-to.x,moved.y-to.y)<2,id+' missed target at '+width)
    assert.ok(Math.hypot(other.x-changed.x,other.y-changed.y)>8,id+' dependent point stayed still')
    await page.locator('svg').first().focus()
    await page.keyboard.press('Home')
    await frame()
    assert.deepEqual(await center(handle),from)
    assert.deepEqual(await center(dependent),other)
   }
   await page.close()
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})

test('the same projection guide describes an orthonormal basis at either sign',()=>{
 const query=sdk.compileProgram(sources['orthogonal-split'])
 for(let i=-156;i<=156;i++){
  const a=i/100,{x,y,discrepancy}=query(0,{a})
  near(x,206*Math.cos(a)-164*Math.sin(a))
  near(y,206*Math.sin(a)+164*Math.cos(a))
  near(x*x+y*y,206**2+164**2)
  near(discrepancy,0)
 }
})
