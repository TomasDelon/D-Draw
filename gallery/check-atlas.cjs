'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const url=require('node:url').pathToFileURL(__dirname+'/../output/gallery/D-Draw.html').href
const entries=require('./sources.json')
const {read}=require('./language.cjs')
async function run(){
 const browser=await chromium.launch()
 try{
  for(const width of process.env.ATLAS_WIDTH?[Number(process.env.ATLAS_WIDTH)]:[1120,768,375]){
   const page=await browser.newPage({offline:true,viewport:{width,height:820}})
   page.setDefaultTimeout(4500)
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   await page.goto(url)
   const cards=page.locator('article')
   const ids=await cards.evaluateAll(els=>els.map(e=>e.row.id))
   assert.equal(new Set(ids).size,entries.length)
   for(const [i,id] of ids.entries()){
    const entry=entries.find(r=>r.id===id)
    if(process.env.ATLAS_ONLY&&!new RegExp(process.env.ATLAS_ONLY).test(id))continue
    const card=cards.nth(i)
    try{
     await card.evaluate(c=>c.scrollIntoView({block:'center'}))
     const frame=card.frameLocator('iframe'),svg=frame.locator('svg').first()
     await svg.waitFor()
     assert(await svg.evaluate(el=>!!el.querySelector('path,circle,line,polygon,rect')&&!el.querySelector('[d*="NaN"],[d*="Infinity"]')))
     const issues=await svg.evaluate(el=>{
      const marks=[...el.querySelectorAll('use[href^="#dd-mark-"],[data-mathjax-label]')].filter(n=>n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden'&&+getComputedStyle(n).opacity>0)
      const bounds=el.getBoundingClientRect(),hits=[]
      for(const [j,m] of marks.entries()){
       const a=m.getBoundingClientRect()
       if(!a.width||!a.height)continue
       const name=n=>n.getAttribute('href')||n.previousElementSibling?.textContent
       if(a.left<bounds.left-1||a.right>bounds.right+1||a.top<bounds.top-1||a.bottom>bounds.bottom+1)hits.push(['clip',name(m)])
       for(const n of marks.slice(0,j)){
        const b=n.getBoundingClientRect()
        if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)hits.push([name(m),name(n)])
       }
      }
      return hits
     })
     if(issues.length)errors.push([width,id,issues.slice(0,4)])
     if(id==='uniform'){
      const path=()=>frame.locator('path[data-object]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('d')).join(''))
      // A correctly rendered poster can hide a broken embedded evaluator.
      // Each independent input must move its corresponding function value.
      const probe=async()=>{
       const pose=()=>svg.evaluate(root=>{
        const coord=(id,attr)=>Number(root.querySelector('circle[data-object="'+id+'"]').getAttribute(attr))
        return [[coord('X','cx'),coord('U','cy')],[coord('Y','cx'),coord('W','cy')]]
       })
       const step=async key=>{
        await svg.press(key)
        await svg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
       }
       const initial=await pose()
       for(const [i,key] of ['ArrowRight','ArrowUp'].entries()){
        await step(key)
        const now=await pose()
        assert(now[i][0]>initial[i][0]&&now[i][1]<initial[i][1],key+' should increase input and output')
        assert.deepEqual(now[1-i],initial[1-i])
        await step('Home')
        assert.deepEqual(await pose(),initial)
       }
      }
      await probe()
      const french=await path()
      await page.selectOption('#interval','us')
      await svg.waitFor()
      assert.notEqual(await path(),french)
      await probe()
      await card.getByLabel('Show source').click()
      assert.match(await card.locator('pre').textContent(),/interval\(L,R,.075,us\)/)
      await page.selectOption('#interval','fr')
      assert.equal(await card.locator('pre').textContent(),read(id,entry.folder))
      await card.getByLabel('Hide source').click()
      await svg.waitFor()
     }
     if(entry.folder==='atlas'){
      const h=frame.locator('[data-handle]').first()
      const pose=()=>h.evaluate(el=>[el.getAttribute('cx'),el.getAttribute('cy')])
      const before=await pose(),b=await h.boundingBox()
      const x=b.x+b.width/2,y=b.y+b.height/2
      // A discrete state only changes after crossing its nearest-neighbour
      // boundary. Probe both axes and both directions, including sparse tracks.
      for(const [dx,dy] of [[-32,26],[88,-64],[-140,-95],[0,152],[270,0],[-270,0]]){
       await page.mouse.move(x,y)
       await page.mouse.down()
       await page.mouse.move(x+dx,y+dy,{steps:4})
       await page.mouse.up()
       await page.waitForTimeout(60)
       if(String(await pose())!==String(before))break
      }
      assert.notDeepEqual(await pose(),before,'stationary handle')
     }
     await card.getByLabel('Show source').click()
     assert.equal(await card.locator('pre').textContent(),read(id,entry.folder))
     await card.getByLabel('Hide source').click()
     await svg.waitFor()
    }catch(e){errors.push([width,id,e.message.slice(0,150)]);console.error(errors.at(-1))}
   }
   console.log(width,process.env.ATLAS_ONLY||'full',ids.filter(id=>!process.env.ATLAS_ONLY||new RegExp(process.env.ATLAS_ONLY).test(id)).length,'cards checked')
   assert.deepEqual(errors,[])
   await page.close()
  }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
