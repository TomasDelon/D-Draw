const assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const {generateDiagram}=require('../sdk')
async function main(){
 const browser=await chromium.launch()
 try{
  for(const width of [365,900]){
   const page=await browser.newPage({offline:true,viewport:{width,height:520}})
   const errors=[]
   page.on('pageerror',error=>errors.push(error.message))
   for(const input of ['f(x)=x^2;P=at(f,drag(.5));show(f,tangent(f,P),P.focus);labels(P)',
     'F=plot(sin(x),-pi,pi);P=at(F,drag(.4));show(F,P.focus);labels(P)',
     'O=dot(0,0);P=polarAt(O,2,drag(1,-pi,pi));show(circle(O,2),P.focus)']){
    const {svg}=generateDiagram(input,{theme:'dark',format:'interactive-svg'})
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'))
    const handle=page.locator('[data-handle]')
    const pos=async()=>{const r=await handle.boundingBox();return [r.x+r.width/2,r.y+r.height/2]}
    const [x,y]=await pos()
    await page.mouse.move(x,y)
    await page.mouse.down()
    await page.mouse.move(x-60,y+30,{steps:6})
    await page.mouse.up()
    await page.waitForTimeout(100)
    const [a,b]=await pos()
    assert.ok(Math.hypot(a-x,b-y)>5,input)
   }
   assert.deepEqual(errors,[])
   await page.close()
  }
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
