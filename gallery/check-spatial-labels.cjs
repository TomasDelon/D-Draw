'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(__dirname+'/../output/gallery/D-Draw.html').href
const ids=['M10-C','M11-C','M12-A','M12-C','C10-C']
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true,viewport:{width:850,height:800}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(url)
  for(const id of ids){
   await page.locator('input').fill(id)
   const card=page.locator('article').first()
   await card.evaluate(c=>c.scrollIntoView({block:'center'}))
   const root=card.frameLocator('iframe').locator('svg').first()
   await root.locator('use[href^="#dd-mark-"]').first().waitFor({timeout:4000})
   const measure=()=>root.evaluate(el=>{
    const dot=el.querySelector('circle[data-handle]').getBoundingClientRect()
    const pin=el.querySelector('use[href^="#dd-mark-"]')
    const label=pin||el.querySelector('text[data-object="P"]').nextElementSibling
    if(!pin&&!label.hasAttribute('data-mathjax-label'))throw Error('Missing local MathJax layer')
    const r=label.getBoundingClientRect()
    return [dot.x+dot.width/2,dot.y+dot.height/2,r.x+r.width/2,r.y+r.height/2,r.width,el.getScreenCTM().a,Number(getComputedStyle(label).opacity)]
   })
   const box=await root.boundingBox(),before=await measure()
   await page.mouse.move(box.x+box.width*.16,box.y+box.height*.52)
   await root.evaluate(el=>el.addEventListener('pointerdown',e=>el._start=[e.clientX,e.clientY,e.pointerId],{once:true}))
   await page.mouse.down()
   let prior=before,travel=0
   for(let j=1;j<=72;j++){
    // The iframe can be scaled by the card. The camera reads local CSS pixels.
    await root.evaluate((el,t)=>{
     const [x,y,pointerId]=el._start
     el.dispatchEvent(new PointerEvent('pointermove',{pointerId,buttons:1,clientX:x+110*t,clientY:y+16*Math.sin(t)}))
    },2*Math.PI*j/72)
    await root.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true)))))
    const now=await measure()
    assert(now[4]>0&&now[6]>0,id+' missing glyph')
    // Track displacement relative to the anchor in model-stage units.
    // An explicit screen offset stays fixed through camera motion.
    const delta=axis=>now[axis+2]-now[axis]-prior[axis+2]+prior[axis]
    const shift=Math.hypot(delta(0),delta(1))/now[5]
    assert(shift<.1,id+' label moved '+shift+' units in one step')
    travel+=Math.hypot(now[0]-prior[0],now[1]-prior[1])
    prior=now
   }
   await page.mouse.up()
   assert(travel>10,id+' orbit')
   assert(Math.hypot(prior[0]-before[0],prior[1]-before[1])<2,id+' orbit closure')
   console.log(id,'projected label follows orbit')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
