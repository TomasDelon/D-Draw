const root=process.env.DDRAW_SDK||require('node:path').resolve('sdk')
const sdk=require(root),assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const examples=name=>Array.from(require('node:fs').readFileSync(root+'/skills/math-diagrams/references/'+name+'.md','utf8').matchAll(/```text\n([\s\S]*?)\n```/g),m=>m[1])
const sources=examples('branches')
assert.equal(sources.length,5)
const regression=examples('methods').find(s=>s.includes('leastSquares('))
assert.ok(regression)
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const [width,theme] of [[365,'dark'],[800,'light']]){
   const page=await b.newPage({offline:true,viewport:{width,height:600}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   for(const [index,s] of [...sources.slice(0,2),regression,examples('methods').at(-1)].entries()){
    const moving=index===3?'[data-object="A"][d]':index===2?'[data-object="F"][d]':index?'[data-object="B"][d]':'[data-endpoint="closed"]'
    for(const format of ['interactive-svg','animated-svg']){
     const {artifact}=sdk.createRevision(s,{format,theme})
     await page.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'))
     const point=page.locator('circle[data-object="P"]').first()
     const pos=async()=>point.evaluate(e=>{const b=e.getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})
     const measure=()=>page.locator(moving).evaluateAll(ns=>ns.map(n=>n.getBoundingClientRect().y))
     if(format==='animated-svg'){
      assert.equal(await page.locator('script').count(),0)
      await page.evaluate(()=>{document.documentElement.pauseAnimations();document.documentElement.setCurrentTime(0)})
     }
     const [x,y]=await pos(),initial=await measure()
     const axes=page.locator(index===3?'path[data-object="B"]':'path[data-object="C"]')
     const before=index>=2?await axes.first().boundingBox():null
     const direction=index>=2&&format==='interactive-svg'?1:-1
     if(format==='interactive-svg'){
      await page.mouse.move(x,y);await page.mouse.down()
      await page.mouse.move(x,y+direction*48,{steps:5});await page.mouse.up()
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
     }else await page.evaluate(()=>document.documentElement.setCurrentTime(3))
     const result=await pos(),updated=await measure()
     assert.ok(direction*(result[1]-y)>3,JSON.stringify({result,y,errors,index,format}))
     assert.notDeepEqual(initial,updated)
     if(index===3)assert.deepEqual(before,await axes.first().boundingBox())
     if(index===2)assert.notDeepEqual(before,await axes.first().boundingBox())
     if(!index){
      const open=page.locator('[data-endpoint="open"]')
      assert.equal(await open.count(),1)
      assert.notEqual(await open.getAttribute('fill'),await open.getAttribute('stroke'))
      const active=await page.locator(moving).nth(1).boundingBox()
      assert.ok(Math.abs(active.y+active.height/2-result[1])<.1)
     }
    }
   }
   assert.deepEqual(errors,[])
   await page.close()
  }
  console.log('Piece endpoints, limit bands linked regression and seed isolation passed 16 drag and playback checks')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
