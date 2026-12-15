const assert=require('node:assert/strict')
const path=require('node:path')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const before=require(path.resolve(process.argv[2]))
const {chromium}=require('../sdk/node_modules/playwright')
const machine='graph();layer(E);layer(O);initial(E);final(E);selected(E);E->O("1");O->E("1");'
async function main(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  const studio=await browser.newPage({offline:true})
  await studio.goto(require('node:url').pathToFileURL(path.resolve('sdk/output/studio/index.html')).href)
  for(const source of require('../sdk/test-quiet.cjs'))for(const theme of ['light','dark']){
   const prior=before.createRevision(source,{format:'static-svg',theme})
   assert.equal(sdk.rebuildRevision(prior.manifest).artifact,prior.artifact)
   const restored=await studio.evaluate(text=>window.dd.recover(text),before.shareRevision(prior.manifest,prior.artifact))
   assert.equal(restored.revisionId,prior.manifest.revisionId)
  }
  for(const mode of ['run("11")','nfa("11")'])for(const theme of ['light','dark']){
   const source=machine+mode
   for(const format of ['static-svg','animated-svg','interactive-svg']){
    const prior=before.createRevision(source,{format,theme})
    assert.equal(sdk.rebuildRevision(prior.manifest).artifact,prior.artifact)
    const restored=await studio.evaluate(text=>window.dd.recover(text),before.shareRevision(prior.manifest,prior.artifact))
    assert.equal(restored.revisionId,prior.manifest.revisionId)
    const r=sdk.createRevision(source,{format,theme})
    if(format!=='interactive-svg')continue
    await page.goto('data:image/svg+xml;base64,'+Buffer.from(r.artifact).toString('base64'))
    for(let i=0;i<3;i++){
     const marks=await page.evaluate(()=>{
      const circles=Array.from(document.querySelectorAll('#graph-node-E circle'))
      const active=Array.from(document.querySelectorAll('[data-step] circle')).filter(n=>n.getClientRects().length)
      return {color:circles[0].getAttribute('fill'),edge:circles[1].getAttribute('stroke'),
       radius:circles[0].r.baseVal.value,center:circles[0].cx.baseVal.value,
       active:active.map(n=>[n.cx.baseVal.value,n.r.baseVal.value,n.getAttribute('fill')])}
     })
     assert.notEqual(marks.color,marks.edge,'accepting ring disappears into selected fill')
     assert.equal(marks.active.length,1)
     const [x,r,fill]=marks.active[0]
     assert.equal(x===marks.center,i!==1)
     if(i!==1){
      assert.ok(r < marks.radius)
      assert.equal(fill,marks.edge)
     }
     await page.keyboard.press('ArrowRight')
    }
   }
  }
  console.log('DFA and NFA marker checks and 24 historical SDK and Studio revisions passed')
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
