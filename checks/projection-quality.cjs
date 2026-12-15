const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const examples=require('../sdk/examples/verification/composition.json')
const engine=require('../sdk/node_modules/playwright')[process.env.STUDIO_BROWSER||'chromium']
async function run(){
 const browser=await engine.launch()
 try{
  const page=await browser.newPage({viewport:{width:640,height:380}})
  await page.route(/^https?:/,route=>route.abort())
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  async function load(input,format){
   const r=sdk.createRevision(input,{format,theme:'dark'})
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(r.artifact).toString('base64'))
  }
  await load(examples.Spiral,'animated-svg')
  const error=await page.evaluate(()=>{
   const root=document.documentElement,path=document.querySelector('[data-trace]'),dot=document.querySelector('circle')
   root.pauseAnimations()
   let max=0
   for(let i=0;i<101;i++){
    root.setCurrentTime(i*.079)
    const length=path.getTotalLength()*(1-parseFloat(getComputedStyle(path).strokeDashoffset))
    const p=path.getPointAtLength(length)
    max=Math.max(max,Math.hypot(dot.cx.animVal.value-p.x,dot.cy.animVal.value-p.y))
   }
   return max
  })
  console.log('Spiral endpoint max SVG error',error)
  assert.ok(error<.4)
  await load(examples.Field,'interactive-svg')
  for(const [x,y] of [[0,0],[90,65],[-130,-100],[100,-220]]){
   await page.mouse.move(320,250)
   await page.mouse.down()
   await page.mouse.move(320+x,250+y,{steps:4})
   await page.mouse.up()
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)))
   const ratio=await page.evaluate(()=>{
    const [shafts,...heads]=document.querySelectorAll('path[data-object="A"]')
    const lines=shafts.getAttribute('d').slice(1).split('M')
    const coords=s=>s.match(/-?[\d.]+/g).map(Number)
    return Math.max(...heads.map((h,i)=>{
     const [a,b,c,d,e,f]=coords(h.getAttribute('d'))
     const [x,y,u,v]=coords(lines[i])
     return (Math.hypot(a-(c+e)/2,b-(d+f)/2)-.02)/Math.hypot(x-u,y-v)
    }))
   })
   assert.ok(ratio>0&&ratio<1/3,ratio)
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,320));process.exitCode=1})
