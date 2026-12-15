'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
async function run(){
 const browser=await chromium.launch()
 try{
  for(const width of [375,1120]){
   const page=await browser.newPage({offline:true,viewport:{width,height:700}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(pathToFileURL(__dirname+'/../output/gallery/Plane.html').href)
   const card=page.locator('article').first()
   const svg=card.frameLocator('iframe').locator('svg').first()
   const center=async i=>{
    const b=await svg.locator('circle').nth(i).boundingBox({timeout:4000})
    return [b.x+b.width/2,b.y+b.height/2]
   }
   const [a,b,c]=await Promise.all([0,1,2].map(center))
   await page.mouse.move(...c)
   await page.mouse.down()
   for(const x of [-4.2,0,4.2,-1]){
    await page.mouse.move(a[0]+(x+3)*(b[0]-a[0])/6,c[1],{steps:5})
    const {points,lines,marker}=await svg.evaluate(async el=>{
     await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
     return {points:Array.from(Array.from(el.querySelectorAll('polygon')).at(-1).points,p=>[p.x,p.y]),
      lines:Array.from(el.querySelectorAll('line'),l=>['x1','y1','x2','y2'].map(k=>+l.getAttribute(k))).slice(-2),
      marker:Array.from(el.querySelectorAll('polyline')).some(p=>p.getClientRects().length)}
    })
    const [[left,y],[right],[cx,cy]]=points
    const near=(v,w)=>assert(Math.abs(v-w)<.02,JSON.stringify({width,x,points,lines,v,w}))
    near((cx-left)/(right-left),(x+3)/6)
    assert(marker)
    const expected=[[cx,cy,cx,y],[cx,y,Math.max(left,Math.min(cx,right)),y]]
    for(const [i,row] of expected.entries())row.forEach((value,j)=>near(lines[i][j],value))
   }
   await page.mouse.up()
   assert.deepEqual(errors,[])
   await page.close()
   console.log(width+' px altitude drag passed')
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
