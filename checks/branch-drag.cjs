const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  for(const ease of ["","ease(smooth);"])for(const a of [1,-1]){
   const input='model();a=parameter('+a+',-2,2);P=dot(a^2,0);Q=dot(a,0);handle(P);'+ease+'show(P);panel(Q)'
   const {artifact}=sdk.createRevision(input,{format:'interactive-svg'})
   await page.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'))
   const target=await page.locator('[data-handle]').boundingBox()
   const position=()=>page.locator('[data-object="Q"]').evaluate(node=>+node.getAttribute('cx')-600)
   const start=await position()
   assert.ok(start*a>0)
   if(ease){
    await page.locator('svg').focus()
    await page.keyboard.press('ArrowRight')
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)))
    const delta=await position()-start
    assert.ok(delta>0&&delta<16,'First smooth step moved '+delta)
    await page.keyboard.press('Home')
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)))
   }
   await page.mouse.move(target.x+target.width/2,target.y+target.height/2)
   await page.mouse.down()
   await page.mouse.move(target.x+target.width/2-48,target.y+target.height/2,{steps:10})
   await page.mouse.up()
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(resolve)))
   const end=await position()
   assert.ok(start*end>0&&Math.abs(end)<Math.abs(start),JSON.stringify({start,end}))
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e.stack.slice(0,400));process.exitCode=1})
