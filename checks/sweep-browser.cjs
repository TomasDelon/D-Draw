const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const read=id=>require('fs').readFileSync(id==='rotation'?'sdk/examples/verification/lessons150/rotation.dd':'sdk/examples/verification/retired/GC'+id+'.dd','utf8').trim()
;(async()=>{
 const browser=await chromium.launch()
 try{
  for(const [width,theme] of [[365,'light'],[720,'dark']]){
   const page=await browser.newPage({hasTouch:true,offline:true,viewport:{width,height:420}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   const root=page.locator('svg')
   const open=async(id,format)=>{
    const svg=sdk.createRevision(read(id),{theme,format}).artifact
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
   }
   const snapshot=()=>root.evaluate(s=>s.mathDiagram.snapshot())
   const drag=async(a,b)=>{
    const [p,q]=await root.evaluate((s,pts)=>pts.map(([x,y])=>{const p=new DOMPoint(x,y).matrixTransform(s.getScreenCTM());return [p.x,p.y]}),[a,b])
    await page.mouse.move(...p);await page.mouse.down();await page.mouse.move(...q,{steps:10});await page.mouse.up()
   }
   for(const id of [12,16,17,19,20]){
    await open(id,'interactive-svg')
    const s=await snapshot(),layer=page.locator('[data-lab]'),first=await layer.innerHTML()
    await drag([15,20],[140,150])
    assert.notEqual(await layer.innerHTML(),first)
    assert.deepEqual((await snapshot()).observations,s.observations)
    await page.keyboard.press('Home')
    if(id===19){
     const [x,y]=s.handles[0].at
     await drag([x,y],[x-75,y-75])
     assert.ok((await snapshot()).observations.angle>25)
    }
    if(id===12||id===17){
     await drag(s.handles[0].at,[345,5])
     assert.ok((await snapshot()).observations.offset>s.observations.offset)
    }
    if([12,17,19].includes(id)){
     const before=(await snapshot()).observations
     await page.keyboard.press('ArrowLeft')
     const after=(await snapshot()).observations
     assert.notDeepEqual(after,before)
     await page.keyboard.press('Space')
     await page.waitForTimeout(140)
     await page.keyboard.press('Space')
     assert.notDeepEqual((await snapshot()).observations,after)
    }
    await page.keyboard.press('Home')
    assert.deepEqual((await snapshot()).observations,s.observations)
   }
   await open('rotation','interactive-svg')
   const lesson=await snapshot(),[px,py]=lesson.handles[0].at
   const cdp=await page.context().newCDPSession(page)
   const touch=async(type,x,y)=>{
    const point=await root.evaluate((s,[x,y])=>{
     const p=new DOMPoint(x,y).matrixTransform(s.getScreenCTM().translate(0,0))
     return {x:p.x,y:p.y}
    },[x,y])
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[point]})
   }
   await touch('touchStart',px,py)
   for(let i=1;i<=5;i++)await touch('touchMove',px-14*i,py-32*i)
   await touch('touchEnd',px,py)
   const touched=(await snapshot()).observations
   assert.ok(touched.t>.6&&touched.t<1.4)
   assert.ok(Math.abs(Math.hypot(...touched.points.P)-1)<1e-8)
   await page.keyboard.press('ArrowRight')
   assert.ok((await snapshot()).observations.t>touched.t)
   await page.keyboard.press('Home')
   assert.deepEqual((await snapshot()).observations,lesson.observations)
   await cdp.detach()
   for(const [id,duration] of [['rotation',6],['06-heading',4],[16,4],[20,3]]){
    await open(id,'animated-svg')
    const at=async t=>root.evaluate((s,t)=>{
     s.pauseAnimations();s.setCurrentTime(t)
     return [...s.querySelectorAll('[data-fps]>g')].filter(g=>getComputedStyle(g).visibility==='visible').map(g=>g.textContent+g.innerHTML.slice(0,100))
    },t)
    const first=await at(0),last=await at(duration+.01)
    if(id==='rotation'){
     assert.doesNotMatch(first.join(''),/h =/)
     const held=await at(2.7)
     assert.match(held.join(''),/h = sin.+0.707/)
     assert.deepEqual(held,await at(3.3))
     assert.match(last.join(''),/h = sin.+ = 1/)
    }
    assert.ok(last.length);assert.notDeepEqual(first,last);assert.deepEqual(first,await at(2*duration+.01))
   }
   assert.deepEqual(errors,[]);await page.close();console.log(width,theme,'orbit, parameter drag and looping playback passed')
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
