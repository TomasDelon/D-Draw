const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const examples=require('../sdk/test-mechanics.cjs')
function render(id,format,theme){
 const r=sdk.createRevision('model();'+examples[id],{format,theme})
 return sdk.shareRevision(r.manifest,r.artifact)
}
function inspect(){
 const find=s=>Array.from(document.querySelectorAll(s)).find(el=>el.getClientRects().length&&+getComputedStyle(el).opacity>0)
 const point=id=>{
  const c=find('circle[data-object="'+id+'"]:not([data-handle])')
  return [c.cx.animVal.value,c.cy.animVal.value]
 }
 return {p:point('P'),y:point('Y'),text:find('text[data-object="Y"]')?.textContent}
}
function verify({p,y,text},x){
 const close=(a,b)=>assert.ok(Math.abs(a-b)<.04,[a,b].join(' != '))
 close(p[0],123+77*x)
 close(p[1],344-77*x*x)
 close(y[0],436+164*x)
 close(y[1],190+164/1.4*(1-x*x/2))
 assert.equal(text,(x*x).toFixed(2))
}
async function run(){
 const browser=await chromium.launch()
 try{
  for(const [width,theme] of [[365,'light'],[800,'dark']]){
   const page=await browser.newPage({offline:true,viewport:{width,height:520}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   const load=async(id,format)=>{
    const svg=render(id,format,theme)
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
   }
   await load('linked','interactive-svg')
   verify(await page.evaluate(inspect),1)
   const pos=await page.locator('[data-handle]').boundingBox()
   await page.mouse.move(pos.x+pos.width/2,pos.y+pos.height/2)
   await page.mouse.down()
   await page.mouse.move(277*width/800,36*width/800,{steps:10})
   await page.mouse.up()
   const settle=()=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
   await settle()
   verify(await page.evaluate(inspect),2)
   await page.keyboard.press('Home');await settle()
   verify(await page.evaluate(inspect),1)
   await load('linked','animated-svg')
   await page.evaluate(()=>document.documentElement.pauseAnimations())
   for(let i=0;i<96;i++){
    await page.evaluate(i=>document.documentElement.setCurrentTime(6*(i+.1)/96),i)
    verify(await page.evaluate(inspect),Math.min(i,96-i)/24)
   }
   assert.deepEqual(errors,[])
   await page.close()
  }
  const titles={linked:'Position and height',binary:'Two-body motion',trajectories:'Unsteady flow',couple:'Force couple',components:'Force components',rolling:'Rolling contact',collision:'Elastic collision',springs:'Coupled displacement',volume:'Control volume'}
  await require('./study-sheet.cjs')(browser,'Mechanics',examples,titles,(id,s)=>id==='linked'||id==='couple'?'interactive-svg':s.includes('u=')?'animated-svg':'static-svg')
  console.log('Linked trajectory, pointer drag, reset and 192 playback positions passed')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
