'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {chromium}=require('playwright')
const {createRevision,rebuildRevision,sampleDrawing}=require('./index.cjs')
const catalog=require('./examples/atelier/automata/catalog.json')

test('the compiled trace responds to clicks, touch and keyboard at three sizes offline',async()=>{
 const browser=await chromium.launch()
 try{
  const errors=[]
  for(const width of [360,365,720]){
   const page=await browser.newPage({offline:true,hasTouch:width<400})
   page.on('pageerror',e=>errors.push(e.message))
   page.on('request',req=>{if(/^https?:/.test(req.url()))errors.push(req.url())})
   async function jump(prefix){
    const box=await page.locator('[data-prefix="'+prefix+'"]').boundingBox()
    const point=[box.x+box.width/2,box.y+box.height/2]
    if(width<400)await page.touchscreen.tap(...point)
    else await page.mouse.click(...point)
   }
   for(const {id,sourceFile} of catalog){
    const src=fs.readFileSync(__dirname+'/examples/atelier/automata/'+sourceFile,'utf8')
    const {manifest,artifact}=createRevision(src,{format:'interactive-svg',theme:'dark'})
    assert.equal(rebuildRevision(manifest).artifact,artifact)
    const [,w,h]=artifact.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)
    await page.setViewportSize({width,height:Math.round(width*h/w)})
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'))
    assert.equal(await page.locator('parsererror').count(),0)
    const {steps}=sampleDrawing(src,0).observations.walk
    async function check(i){
     const result=await page.evaluate(()=>{
      const svg=document.querySelector('svg')
      const visible=svg.querySelectorAll('[data-step][display="inline"]')
      const el=visible[0],fields=el.querySelector('[data-cursor]')
      const all=name=>[...el.querySelectorAll('['+name+']')].map(e=>e.getAttribute(name))
      const glyphs=svg.querySelectorAll('[data-mml-node="math"]')
      const clipping=[...glyphs].some(g=>{
       if(g.closest('[display="none"]'))return false
       const {width,height,left,right,top,bottom}=g.getBoundingClientRect()
       return !width||!height||left<0||top<0||right>innerWidth||bottom>innerHeight
      })
      return {visible:visible.length,i:+el.dataset.step,cursor:+fields.dataset.cursor,
       states:all('data-current-state'),edges:all('data-current-edge'),stop:fields.dataset.stop,clipping,
       clock:fields.dataset.clock,time:fields.dataset.instant,counter:fields.dataset.counter}
     })
     const {cursor,states,edges,stop=''}=steps[i]
     const field=key=>steps[i][key]?.toString()
     assert.deepEqual(result,{visible:1,i,cursor,states,edges,stop,clipping:false,
      clock:field('clock'),time:field('time'),counter:field('counter')},id+' step '+i+' at '+width)
    }
    for(let i=0;i<steps.length;i++){
     if(i)await page.keyboard.press('ArrowRight')
     await check(i)
     if(process.env.TRACE_SCREENSHOTS){
      await page.screenshot({path:process.env.TRACE_SCREENSHOTS+'/'+id+'-'+width+'-'+i+'.png'})
     }
    }
    await page.keyboard.press('Home')
    await check(0)
    await page.keyboard.press('ArrowLeft')
    await check(steps.length-1)
    await page.mouse.click(10,10)
    await check(0)
    for(const prefix of new Set(steps.map(s=>s.cursor))){
     await jump(prefix)
     await check(steps.findLastIndex(s=>s.cursor===prefix&&s.kind!=='delay'&&s.kind!=='blocked'))
    }
   }
   // Jump across a disabled edge. Its symbol is struck out but the
   // consumed prefix and the last valid memory value remain intact.
   for(const [id,before,after] of [['bounded-buffer','aababbc','aaabbbc'],['reset-window','1,3,5','1,3,7']]){
    const src=fs.readFileSync(__dirname+'/examples/atelier/automata/'+id+'.dd','utf8').replace(before,after)
    const {artifact}=createRevision(src,{format:'interactive-svg',theme:'dark'})
    const [,w,h]=artifact.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)
    await page.setViewportSize({width,height:Math.round(width*h/w)})
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(artifact).toString('base64'))
    const current=page.locator('[data-step][display="inline"]')
    await jump(2)
    assert.equal(await current.locator('[data-cursor="2"][data-stop=""]').count(),1)
    await jump(3)
    assert.equal(await current.locator('[data-cursor="2"][data-stop="reject"] [data-blocked="3"]').count(),1)
    assert.equal(await current.locator('[data-current-state],[data-current-edge]').count(),0)
    const memory=id==='reset-window'?'[data-clock="4"]':'[data-counter="2"]'
    assert.equal(await current.locator(memory).count(),1)
    if(process.env.TRACE_SCREENSHOTS)
     await page.screenshot({path:process.env.TRACE_SCREENSHOTS+'/'+id+'-'+width+'-blocked.png'})
   }
   await page.close()
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})
