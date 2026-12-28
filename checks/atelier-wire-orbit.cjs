'use strict'
// node checks/atelier-wire-orbit.cjs --browser
const assert=require('node:assert/strict')
const {test}=require('node:test')
const {readFileSync}=require('node:fs')
const sdk=require('../sdk')
const source=readFileSync(__dirname+'/../sdk/examples/atelier/fields/parallel-wires.dd','utf8')
const atCamera=(yaw,pitch)=>source.replace(/camera\(.*\)/,'camera('+yaw+','+pitch+',1,0,0,0)')
const near=(x,y,tol=.001)=>assert.ok(Math.abs(x-y)<tol,x+' versus '+y)

test('looking along the gap or either wire keeps the force law through reversal',()=>{
 for(const [yaw,pitch] of [[Math.PI/2,0],[0,1.57],[0,-1.57]]){
  const sample=sdk.compileSampler(atCamera(yaw,pitch))
  for(const phase of [.25,.5,.75]){
   const {svg,observations:{signals}}=sample(phase)
   assert.doesNotMatch(svg,/NaN|Infinity|undefined/)
   const force=9830*Math.sin(2*Math.PI*phase)/208
   near(signals.forceLeft,force)
   near(signals.forceRight,-force)
   near(signals.fieldAtLeft,-force)
   near(signals.fieldAtRight,9830/208)
  }
 }
})

if(process.argv.includes('--browser'))test('orbit, drag the projected separation, then restore both wires with Home',async()=>{
 const {chromium}=require('../sdk/node_modules/playwright')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 try{
  const options={offline:true,reducedMotion:'reduce',viewport:{width:720,height:540}}
  const page=await browser.newPage(options)
  const poster=await browser.newPage(options)
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  const url=(src,format)=>{
   const {artifact}=sdk.createRevision(src,{format,theme:'dark'})
   return 'data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64')
  }
  await page.goto(url(source,'interactive-svg'))
  const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  const drag=async(x,y,dx,dy)=>{
   await page.mouse.move(x,y)
   await page.mouse.down()
   await page.mouse.move(x+dx,y+dy,{steps:5})
   await page.mouse.up()
   await frame()
  }
  // Recover the tips from the actual paths, in the same frame as the control.
  const read=()=>page.evaluate(()=>{
   const control=document.querySelector('[data-axis="along"]')
   const matrix=control.getScreenCTM()
   const all=selector=>Array.from(document.querySelectorAll(selector))
   const vectors=all('path[stroke-width="3.3"]').map(shaft=>{
    const transform=matrix.inverse().multiply(shaft.getScreenCTM())
    const {x,y}=shaft.getPointAtLength(0).matrixTransform(transform)
    const tip=shaft.nextElementSibling.getPointAtLength(0).matrixTransform(transform)
    return [x,y,tip.x-x,tip.y-y]
   })
   const rings=all('g[mask] > ellipse').map(el=>{
    const shape=['cx','cy','rx','ry'].map(key=>+el.getAttribute(key))
    const heads=Array.from(el.parentNode.querySelectorAll('g > path'),head=>{
     const transform=matrix.inverse().multiply(head.getScreenCTM())
     const tip=head.getPointAtLength(0).matrixTransform(transform)
     return [transform.e,transform.f,tip.x-transform.e,tip.y-transform.f]
    })
    return {shape,heads}
   })
   const order=all('use').map(el=>getComputedStyle(el).display!=='none')
   return {vectors,rings,order,gap:+control.getAttribute('aria-valuenow'),scale:matrix.a}
  })
  const check=async(yaw,pitch,d)=>{
   const view=await read()
   near(view.gap,d,.01)
   const {gap}=view,c=Math.cos(yaw),s=Math.sin(yaw),p=Math.sin(pitch),q=Math.cos(pitch)
   const X=[c,s*p],Y=[s,-c*p]
   const current=Math.sin(2*Math.PI*1.84/8),b=9830/gap,f=current*b
   const vector=(side,z,magnitude,[x,y])=>[360+side*gap*c/2,270+side*gap*s*p/2-z*q,magnitude*x,magnitude*y]
   const expected=[vector(1,124.4,2.35*b,Y),vector(-1,-124.4,-2.35*f,Y),vector(-1,0,f,X),vector(1,0,-f,X)]
   assert.equal(view.vectors.length,4)
   view.vectors.forEach((v,i)=>v.forEach((n,j)=>near(n,expected[i][j])))
   assert.equal(view.rings.length,2)
   view.rings.forEach(({shape:[x,y,rx,ry],heads},layer)=>{
    const i=p>=0?1-layer:layer
    near(x,expected[2+i][0])
    near(y,expected[i][1]+(2*i-1)*gap*s*p)
    near(rx,gap)
    near(ry,gap*Math.abs(p))
    assert.equal(heads.length,4)
    for(const [a,b,u,v] of heads){
     // Undo foreshortening. Both currents are positive at the poster time.
     const dx=a-x,dy=(y-b)/p
     near(Math.hypot(dx,dy),gap)
     near((dx*u-dy*v/p)/gap,0)
     assert.ok(-dx*v/p-dy*u>0,'field circulates with the right hand rule')
    }
   })
   assert.deepEqual(view.order,[s>=0,s<0])
   return view
  }
  const pitch=Math.asin(.31)
  const initial=await check(.51,pitch,208)
  for(const [dx,dy] of [[140,-100],[-222,84]]){
   await drag(305,240,dx,dy)
   const yaw=.51-.009*dx,tilt=pitch+.008*dy
   const {scale}=await check(yaw,tilt,208)
   // A stale mask or wire instance can survive even if every arrow moved.
   await page.evaluate(()=>document.activeElement?.blur())
   await poster.goto(url(atCamera(yaw,tilt),'static-svg'))
   assert.ok((await page.screenshot()).equals(await poster.screenshot()),'camera and exported poster differ')
   const rect=await page.locator('[data-axis="along"] rect').first().boundingBox()
   await drag(rect.x+rect.width/2,rect.y+rect.height/2,-22*scale*Math.cos(yaw),-22*scale*Math.sin(yaw)*Math.sin(tilt))
   await check(yaw,tilt,164)
   await page.locator('svg').first().focus()
   await page.keyboard.press('Home')
   await frame()
   assert.deepEqual(await read(),initial)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
