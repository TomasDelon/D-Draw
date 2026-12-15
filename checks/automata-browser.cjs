const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {chromium}=require('../sdk/node_modules/playwright')
const assert=require('node:assert/strict')
const cases=['graph();regex("(a|b)*abb");alphabet("ab");nfa("aabb");minimize()','graph();layer(A,B);layer(C,D);f:A--C;g:A--D;h:B--C;matching(paths)']
;(async()=>{
 const b=await chromium.launch()
 try{
  for(const [width,theme] of [[365,'dark'],[800,'light']]){
   const page=await b.newPage({offline:true,viewport:{width,height:720}})
   const errors=[]
   page.on('pageerror',e=>errors.push(e.message))
   for(const [j,source] of cases.entries())for(const format of ['interactive-svg','animated-svg']){
    const r=sdk.createRevision(source,{format,theme})
    assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source)
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(r.artifact).toString('base64'))
    const live=format==='interactive-svg'
    if(live)await page.locator('svg').focus()
    else assert.equal(await page.locator('script').count(),0)
    for(let i=0;i<5;i++){
     if(live&&i)await page.keyboard.press('ArrowRight')
     if(!live)await page.evaluate(t=>{document.documentElement.pauseAnimations();document.documentElement.setCurrentTime(t)},.8*i+.2)
     const active=page.locator('[data-step]').nth(i)
     assert.deepEqual(await page.locator('[data-step]').evaluateAll(nodes=>nodes.filter(n=>getComputedStyle(n).display!=='none').map(n=>n.getAttribute('data-step'))),[String(i)])
     if(!j){
      const index=sdk.sampleDrawing(source,i/5).observations.subset
      assert.equal(await active.locator('rect').getAttribute('data-active-subset'),String(index))
      const marker=await active.locator('rect').boundingBox(),row=await page.locator('[data-subset-row="'+index+'"]').boundingBox()
      assert.ok(row.y>=marker.y-1&&row.y+row.height<=marker.y+marker.height+1)
     }else if(i===3)assert.equal(await active.locator('[data-augment="remove"]').count(),1)
     if(width===365&&live&&i===3)await page.screenshot({path:'output/dd/machine'+j+'.png'})
    }
   }
   assert.deepEqual(errors,[])
   await page.close()
  }
  console.log('40 interactive and script-free machine and augmentation steps passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
