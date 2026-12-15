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
  // The wireframe version exposes uninterrupted shafts at identical coordinates.
  // Compare both versions after each gesture, including partially hidden arrows.
  const reference=[]
  for(const wire of [true,false]){
   await load(wire?examples.Field.replace('show(', 'material(W,blue,1,0,wire);use(G,W);show('):examples.Field,'interactive-svg')
   let step=0
   for(const [x,y] of [[0,0],[90,65],[-130,-100],[100,-220]]){
    await page.mouse.move(320,250)
    await page.mouse.down()
    await page.mouse.move(320+x,250+y,{steps:4})
    await page.mouse.up()
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)))
    const {shafts,heads}=await page.evaluate(()=>{
     const paths=[...document.querySelectorAll('path[data-object="A"]')]
     const coords=s=>s.match(/-?[\d.]+/g).map(Number)
     return {
      shafts:paths.filter(p=>p.getAttribute('fill')==='none').flatMap(p=>p.getAttribute('d').slice(1).split('M').map(coords)),
      heads:paths.filter(p=>p.getAttribute('fill')!=='none').map(p=>coords(p.getAttribute('d')))
     }
    })
    if(wire)reference.push(shafts)
    const full=reference[step++]
    assert.equal(heads.length,full.length)
    assert.ok(heads.length>0)
    for(const [i,[a,b,c,d,e,f]] of heads.entries()){
     const [x,y,u,v]=full[i]
     assert.deepEqual([a,b],[u,v])
     assert.ok(Math.hypot(a-(c+e)/2,b-(d+f)/2)<=Math.hypot(x-u,y-v)/3+.02)
     assert.ok(shafts.some(line=>line.at(-2)===u&&line.at(-1)===v),'shaft failed to reach arrowhead')
    }
   }
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,320));process.exitCode=1})
