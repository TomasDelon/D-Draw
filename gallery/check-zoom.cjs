'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(__dirname+'/../output/gallery/D-Draw.html').href
const entries=require('./sources.json')
async function run(){
 const browser=await chromium.launch()
 try{
  const errors=[]
  for(const width of [375,1120]){
   const page=await browser.newPage({offline:true,viewport:{width,height:820}})
   page.setDefaultTimeout(2500)
   page.on('pageerror',e=>errors.push([width,e.message]))
   await page.goto(url)
   const cards=page.locator('article')
   const rows=await cards.evaluateAll(els=>els.map(e=>[e.row.id,e.row.format]))
   assert.deepEqual(rows.map(([id])=>id).sort(),entries.map(r=>r.id).sort())
   let passed=0
   for(const [i,[id,format]] of rows.entries()){
    if(format!=='interactive-svg')continue
    try{
     const card=cards.nth(i)
     await card.evaluate(c=>c.scrollIntoView({block:'center'}))
     const svg=card.frameLocator('iframe').locator('svg').first()
     const view=()=>svg.evaluate(el=>{
      const target=el.querySelector('svg#canvas')||el.querySelector('svg#md-viewport')||el
      const m=target.getScreenCTM()
      return Math.hypot(m.a,m.b)
     })
     const initial=await view(),b=await svg.boundingBox()
     await page.mouse.move(b.x+b.width*.5,b.y+b.height*.5)
     await page.mouse.wheel(0,-240)
     for(let j=0;j<5&&await view()===initial;j++)await page.waitForTimeout(25)
     const zoom=await view()
     assert(initial>0&&zoom>initial*1.01,initial+' -> '+zoom)
     passed++
    }catch(e){errors.push([width,id,e.message.slice(0,110)]);console.error(errors.at(-1))}
   }
   assert.equal(passed+errors.filter(e=>e[0]===width).length,rows.filter(r=>r[1]==='interactive-svg').length)
   console.log(width,passed,'wheel zooms')
   await page.close()
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
