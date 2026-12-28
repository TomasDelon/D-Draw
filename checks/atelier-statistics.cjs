'use strict'
// node checks/atelier-statistics.cjs [--browser]
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const sdk=require('../sdk')
const dir=__dirname+'/../sdk/examples/atelier/statistics/'
const sources=Object.fromEntries(require(dir+'catalog.json').map(({id,sourceFile})=>[id,readFileSync(dir+sourceFile,'utf8')]))
const interactive={format:'interactive-svg',theme:'dark'}
const near=(x,y,tol=1e-7)=>assert.ok(Math.abs(x-y)<tol,x+' versus '+y)
const sum=xs=>xs.reduce((a,b)=>a+b,0)

test('each SVG recovers the editable scene and agrees with numerical queries',()=>{
 for(const source of Object.values(sources)){
  const drawing=sdk.createRevision(source,interactive)
  const copy=sdk.recoverRevision(sdk.shareRevision(drawing.manifest,drawing.artifact))
  assert.equal(copy.manifest.source.input,source)
  assert.ok(drawing.artifact===sdk.rebuildRevision(copy.manifest).artifact)
  assert.deepEqual(sdk.compileSampler(source)(0).observations.signals,sdk.compileProgram(source)(0))
  for(const format of ['static-svg','animated-svg']){
   const {svg}=sdk.generateDiagram(source,{format,theme:'dark'})
   assert.doesNotMatch(svg,/NaN|Infinity|undefined|<script/)
  }
 }
})

test('covariance is E[XY] minus E[X]E[Y] including at both zero crossings',()=>{
 for(const first of [3,4]){
  const source=sources['signed-covariance'].replace('Y=list(3,','Y=list('+first+',')
  const run=sdk.compileProgram(source)
  for(let i=0;i<=160;i++){
   const h=1+i/20,Y=[first,8,2,9,4,h]
   const {meanX,meanY,lastArea,covariance}=run(0,{h})
   near(meanX,3.5)
   near(meanY,sum(Y)/6)
   near(lastArea,2.5*(h-meanY))
   near(covariance,sum(Y.map((y,i)=>y*(i+1)))/6-meanX*meanY)
  }
  near(run(0,{h:first+1}).covariance,0)
  near(run(0,{h:(23+first)/5}).lastArea,0)
 }
})

test('the least-squares residuals are orthogonal to the intercept and the predictor',()=>{
 for(const second of [5.5,5.75]){
  const Y=[3,second,4.5,7,5,6.5,7.5,9]
  const run=sdk.compileProgram(sources['least-squares'].replace('3,5.5,','3,'+second+','))
  const {bestSlope,minimum,total}=run(0)
  near(total,sum(Y.map(y=>(y-sum(Y)/8)**2)))
  near(run(0,{b:0}).residual,total)
  near(run(0,{b:2*bestSlope}).residual,total)
  for(const b of [bestSlope,...Array.from({length:151},(_,i)=>(i-10)/100)]){
   const {slope,intercept,residual}=run(0,{b})
   near(slope,b)
   const errors=Y.map((y,i)=>y-intercept-slope*(i+1))
   near(sum(errors),0)
   near(residual,sum(errors.map(e=>e*e)))
   near(residual-minimum,42*(b-bestSlope)**2)
   if(b===bestSlope)near(sum(errors.map((e,i)=>e*(i+1))),0)
  }
 }
})

if(process.argv.includes('--browser'))test('offline gestures keep rectangle areas, bars and both slope handles in sync',async()=>{
 const {chromium}=require('../sdk/node_modules/playwright')
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 const errors=[]
 try{
  for(const width of [340,750]){
   const touch=width===340
   const page=await browser.newPage({offline:true,viewport:{width,height:width},hasTouch:touch,reducedMotion:'reduce'})
   page.on('pageerror',e=>errors.push(e.message))
   const session=await page.context().newCDPSession(page)
   const frame=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   async function drag(axis,delta){
    const from=await page.locator('[data-axis="'+axis+'"] circle').first().evaluate(el=>{
     const p=new DOMPoint(el.cx.baseVal.value,el.cy.baseVal.value).matrixTransform(el.getScreenCTM())
     return {x:p.x,y:p.y}
    })
    const to={...from,[axis]:from[axis]+delta*width/750}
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
     await frame()
    }
   }
   const read=()=>page.evaluate(()=>({
    rects:[...document.querySelectorAll('rect')].map(r=>[r.y.baseVal.value,r.width.baseVal.value,r.height.baseVal.value]),
    grips:[...document.querySelectorAll('[data-control]')].map(g=>{
     const p=g.querySelector('circle')
     return [+g.getAttribute('aria-valuenow'),p.cx.baseVal.value,p.cy.baseVal.value]
    })
   }))
   for(const [id,source] of Object.entries(sources)){
    const {svg}=sdk.generateDiagram(source,interactive)
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
    const initial=await read(),run=sdk.compileProgram(source)
    if(id==='signed-covariance'){
     await drag('y',190)
     const {grips:[[h]],rects}=await read()
     near(h,2,.1)
     const signed=rects.map(([y,,height])=>(y<608?height:-height)/13.2)
     near(sum(signed)/6,run(0,{h}).covariance,.001)
     near(signed[5],run(0,{h}).lastArea,.001)
    }else{
     const d=await page.locator('path[d*=" Q "][stroke="#ffbf70"]').getAttribute('d')
     const [,,start,,middleX,middleY,,end]=d.split(' ').map(Number)
     near(middleX,165+370*.65)
     for(const [axis,target] of [['y',0],['x',2/3]]){
      const b0=(await read()).grips[0][0]
      await drag(axis,(target-b0)*(axis==='x'?370:-26*4.3))
      const {grips:[[b,,tipY],[other,px,py]],rects}=await read()
      near(b,target,.025)
      near(other,b)
      const {total,residual}=run(0,{b})
      near(tipY,342-26*(6+4.3*b),.001)
      near(px,165+370*b,.001)
      near(py,680-8.8*residual,.001)
      const t=(b+.1)/1.5
      near(py,(1-t)**2*start+2*t*(1-t)*middleY+t*t*end,.001)
      const areas=rects.map(([,w,h])=>{near(w,h,.001);return w*h/26**2})
      near(sum(areas.slice(0,8)),total,.001)
      near(sum(areas.slice(8)),residual,.001)
     }
    }
    await page.locator('svg').first().focus()
    await page.keyboard.press('Home')
    await frame()
    assert.deepEqual(await read(),initial)
   }
   await page.close()
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
