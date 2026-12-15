const root=process.env.DDRAW_SDK||require('node:path').resolve('sdk')
const sdk=require(root),assert=require('node:assert/strict')
const {chromium}=require('../sdk/node_modules/playwright')
const sources=require('node:fs').readFileSync(root+'/skills/math-diagrams/references/graph.md','utf8').split('\n')
 .filter(s=>/^graph\(\).*;(stack|tape|parse|expand|infer|truth|forall|exists)\(/.test(s))
assert.equal(sources.length,7)
;(async()=>{
 const b=await chromium.launch()
 let comparisons=0
 try{
  for(const [width,theme] of [[365,'dark'],[800,'light']]){
   const page=await b.newPage({offline:true,viewport:{width,height:720}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   for(const source of sources)for(const format of ['interactive-svg','animated-svg']){
    const r=sdk.createRevision(source,{format,theme})
    assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source)
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(r.artifact).toString('base64'))
    if(source.includes('infer(')){
     for(const op of ['→','∨']){
      const paths=page.locator('[data-operator="'+op+'"]')
      assert.equal(await paths.count(),2)
      for(const path of await paths.all()){
       const box=await path.boundingBox()
       assert.ok(box.width>4&&box.height>3)
      }
     }
    }
    const live=format==='interactive-svg'
    if(live)await page.locator('svg').focus()
    else assert.equal(await page.locator('script').count(),0)
    const {steps,algorithm}=sdk.sampleDrawing(source,0).observations.walk
    for(const [i,state] of steps.entries()){
     if(live&&i)await page.keyboard.press('ArrowRight')
     if(!live)await page.evaluate(t=>{document.documentElement.pauseAnimations();document.documentElement.setCurrentTime(t)},.8*i+.2)
     const active=page.locator('[data-step]').nth(i)
     assert.deepEqual(await page.locator('[data-step]').evaluateAll(nodes=>nodes.filter(n=>getComputedStyle(n).display!=='none').map(n=>n.getAttribute('data-step'))),[String(i)])
     if(state.span)assert.equal(await active.locator('[data-span]').getAttribute('data-span'),state.span.join(':'))
     if(algorithm==='stack'||algorithm==='tape'){
      assert.equal(await active.locator('[data-memory]').getAttribute('data-position'),String(state.cursor??state.head))
      const glyphs=await active.locator('rect').evaluateAll(nodes=>nodes.map(n=>[n.getAttribute('data-stack'),n.getAttribute('data-tape'),n.nextElementSibling.textContent]))
      for(const [a,t,g] of glyphs){
       if(a!==null)assert.equal(g,state.stack[a]??'∅')
       if(t!==null)assert.equal(g,state.cells[t]??'□')
      }
     }
     if(algorithm==='expand')assert.ok((await active.textContent()).includes(state.form))
     if(algorithm==='logic'){
      assert.equal(await active.locator('[data-truth-row]').getAttribute('data-truth-row'),String(i))
      assert.equal(await active.locator('circle,rect:not([data-truth-row])').count(),state.states.length)
      assert.equal(state.states.includes('n0'),state.value)
     }
     if(algorithm==='proof')assert.equal(await active.locator('circle,rect').count(),state.states.length)
     comparisons++
    }
    if(live){await page.keyboard.press('Home');assert.equal(await page.locator('[data-step]').first().getAttribute('display'),'inline')}
    if(width===365&&live)await page.screenshot({path:'output/dd/'+algorithm+'-mobile.png'})
   }
   assert.deepEqual(errors,[])
   await page.close()
  }
  console.log(comparisons,'offline memory and derivation steps passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
