const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const engine=require('../sdk/node_modules/playwright')[process.env.STUDIO_BROWSER||'chromium']
const source='A=dot(-1,0,-1);B=dot(1,0,1);P=plane(z=0);L=segment(A,B);show(P.faint,L.highlight,A,B);orbitCamera(0,0,90)'
async function run(){
 const browser=await engine.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:640,height:380}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  async function load(input,format,theme){
   const {artifact}=sdk.createRevision(input,{format,theme})
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'))
   await settle()
  }
  async function check(behind){
   const parts=await page.evaluate(()=>{
    const live=[...document.querySelectorAll('path[data-object="L"]')].filter(n=>{
     for(let p=n;p;p=p.parentElement)if(getComputedStyle(p).display==='none')return false
     return true
    })
    return live.map(n=>{
     const style=getComputedStyle(n)
     const first=n.getPointAtLength(0),last=n.getPointAtLength(n.getTotalLength())
     return {side:n.dataset.depth,opacity:+style.strokeOpacity,dashed:style.strokeDasharray!=='none',start:first.y,end:last.y}
    })
   })
   assert.equal(parts.length,2)
   const rear=parts.find(p=>p.side==='rear'),front=parts.find(p=>p.side==='front')
   assert.ok(rear.dashed&&!front.dashed&&rear.opacity<front.opacity)
   assert.ok(Math.abs((behind==='A'?rear.end:rear.start)-190)<.05)
   assert.ok(Math.abs((behind==='A'?front.start:front.end)-190)<.05)
  }
  for(const theme of ['light','dark']){
   // Check rendered pixels as well as SVG attributes. Compare each half
   // of the vertical stroke with adjacent pixels on the same flat fill.
   const still=sdk.createRevision(source,{format:'static-svg',theme}).artifact
   await page.goto('about:blank')
   const contrast=await page.evaluate(async svg=>{
    const canvas=document.createElement('canvas')
    canvas.width=640;canvas.height=380
    const ctx=canvas.getContext('2d'),img=new Image()
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
    await img.decode()
    ctx.drawImage(img,0,0,640,380)
    return [-1,1].map(side=>{
     let sum=0
     for(let i=14;i<40;i++){
      const row=ctx.getImageData(320,190+side*i,9,1).data
      for(let j=0;j<3;j++)sum+=Math.abs(row[j]-row[32+j])
     }
     return sum
    })
   },still)
   assert.ok(contrast[0]>0&&contrast[1]>2*contrast[0],theme+' rear/front pixel contrast '+contrast)
   await load(source,'interactive-svg',theme)
   await check('A')
   for(let i=0;i<12;i++)await page.keyboard.press('ArrowDown')
   await settle()
   await check('B')
   await page.keyboard.press('Home');await settle()
   await check('A')
   await load(source.replace('z=0','z=h').replace('A=dot','h=drag(-2,2);A=dot'),'animated-svg',theme)
   for(const t of [0,.25,.5,.75,1]){
    await page.evaluate(t=>{
     const svg=document.documentElement
     svg.pauseAnimations()
     svg.setCurrentTime(t*svg.querySelector('animate').getSimpleDuration())
    },t)
    await settle()
    if(t===.25||t===.75)await check('A')
    else{
     const sides=await page.evaluate(()=>[...document.querySelectorAll('path[data-object="L"]')].filter(n=>getComputedStyle(n.closest('[data-frame]')).display!=='none').map(n=>n.dataset.depth))
     assert.deepEqual(sides,[t===.5?'rear':'front'])
    }
   }
   await load('model();P=graph(0,-2,2);A=dot(-.4,0,-.3);B=dot(.4,0,.3);L=vector(A,B);show(P,L,A,B)','interactive-svg',theme)
   await page.mouse.move(160,200);await page.mouse.down();await page.mouse.move(160,100,{steps:10});await page.mouse.up();await settle()
   assert.equal(await page.locator('circle[data-object="B"]').getAttribute('data-depth'),'rear')
  }
  const studies=require('../sdk/examples/verification/spatial-tools.json')
  for(const name of ['Three points','Tangent plane','Piercing point','Two planes','Cylinder section']){
   await load(studies[name],'interactive-svg','dark')
   const hidden=()=>page.evaluate(()=>[...document.querySelectorAll('[data-depth="rear"]')].map(e=>[e.dataset.object,e.tagName]))
   const before=await hidden()
   await page.keyboard.press('ArrowDown');await settle()
   await page.keyboard.press('Home');await settle()
   assert.deepEqual(await hidden(),before,name+' changed visibility on reset')
  }
  assert.deepEqual(errors,[])
  console.log('Depth reversal, reset, moving plane playback and plain graph orbit passed in both themes')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,550));process.exitCode=1})
