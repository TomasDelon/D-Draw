const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const two=require('../sdk/test-independent.cjs')
const single='model();u=parameter(0,-2,2);P=dot(u,1);Q=dot(u/2,-1);L=segment(P,Q);show(L,Q,P);handle(P)'
const settle=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const [width,theme] of [[365,'light'],[800,'dark']]){
   const page=await b.newPage({offline:true,hasTouch:true,viewport:{width,height:520}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   const open=async source=>{
    const {artifact}=sdk.createRevision(source,{format:'interactive-svg',theme})
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'))
   }
   const pos=n=>page.locator('circle[data-object="'+n+'"]').first().evaluate(e=>{
    const b=e.getBoundingClientRect()
    return [b.x+b.width/2,b.y+b.height/2]
   })
   const drag=async(n,x,y)=>{
    await page.mouse.move(...await pos(n))
    await page.mouse.down()
    await page.mouse.move(x,y,{steps:5})
    await page.mouse.up()
    await settle(page)
   }
   await open(single)
   const initial=await pos('P')
   await drag('Q',width*.85,initial[1])
   assert.deepEqual(await pos('P'),initial,'Dragging a dependent point changed its driver')
   const X=async n=>(await pos(n))[0]
   await drag('P',width-1,initial[1])
   const end=await X('P')
   assert.ok(end>width*.8)
   assert.ok(Math.abs((end+initial[0])/2-await X('Q'))<.2)
   await drag('P',1,initial[1])
   assert.ok(Math.abs(end+await X('P')-width)<.2)
   await open(two)
   const cues=async()=>page.locator('[data-control]').evaluateAll(nodes=>nodes.map(n=>Number(getComputedStyle(n).fillOpacity)))
   await page.mouse.move(8,8)
   await page.waitForTimeout(170)
   assert.ok((await cues()).every(a=>a>0&&a<.2))
   await page.mouse.move(...await pos('Q'))
   await page.mouse.down()
   await page.waitForTimeout(170)
   const [q,p]=await cues()
   assert.ok(q>0&&q<.25&&p===0,'Only the active control should retain its cue')
   await page.mouse.up()
   await page.waitForTimeout(170)
   assert.ok((await cues()).every(a=>a>0&&a<.2))
   const cdp=await page.context().newCDPSession(page)
   const touch=async(type,xy)=>{
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:xy?[{x:xy[0],y:xy[1],id:0}]:[]})
    await settle(page)
   }
   const center=await pos('O'),q0=await pos('Q'),p0=await pos('P')
   for(const name of ['Q','P']){
    for(const sign of [-1,1]){
     await page.keyboard.press('Home');await settle(page)
     await page.keyboard.press('=');await settle(page)
     const [a,b]=await pos('O'),scale=((await pos('Q'))[0]-a)/4
     assert.ok(scale>(q0[0]-center[0])/4)
     await touch('touchStart',await pos(name))
     await touch('touchMove',name==='Q'?[a-scale*.3,b-sign*scale*4.4]:[a+scale*(sign<0?.35:3.7),b])
     await touch('touchEnd')
     const [px,py]=await pos('P'),[qx,qy]=await pos('Q')
     const near=(v,w)=>assert.ok(Math.abs(v-w)<.035,JSON.stringify({name,sign,v,w}))
     near((qx-a)/scale,name==='Q'?0:4)
     near((b-qy)/scale,name==='Q'?4*sign:0)
     near(Math.hypot(px-a,py-b)/scale,name==='P'?2+sign:2)
     const key=name==='P'?(sign>0?'ArrowDown':'ArrowUp'):(sign>0?'ArrowLeft':'ArrowRight')
     await page.keyboard.press(key);await settle(page)
     const [u,v]=await pos(name)
     assert.ok(Math.hypot(u-(name==='P'?px:qx),v-(name==='P'?py:qy))>.15)
     await page.keyboard.press('Home');await settle(page)
     assert.deepEqual(await pos('P'),p0)
     assert.deepEqual(await pos('Q'),q0)
    }
   }
   assert.deepEqual(errors,[])
   await page.close()
  }
  console.log('Derived points, all four touch limits after zoom, keyboard adjustment, reset and hover isolation passed at both widths')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
