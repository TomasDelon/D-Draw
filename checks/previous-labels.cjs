const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const before=require(resolve(process.argv[2]))
const {chromium}=require('../sdk/node_modules/playwright')
const fixtures=require('../sdk/test-tracked-labels.cjs')
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  await page.goto(pathToFileURL(resolve('sdk/output/studio/index.html')).href)
  let count=0
  for(const [name,s] of Object.entries(fixtures)){
   for(const format of ['static-svg','interactive-svg','animated-svg']){
    if(format==='animated-svg'&&!['orbit','crossing'].includes(name))continue
    for(const theme of ['light','dark']){
     const result=await page.evaluate(([s,f,t])=>window.dd.compile(s,f,t),[s,format,theme])
     assert.ok(result.svg===sdk.createRevision(s,result.options).artifact,name+' '+format)
     const old=before.createRevision(s,{format,theme})
     assert.ok(sdk.rebuildRevision(old.manifest).artifact===old.artifact)
     const shared=before.shareRevision(old.manifest,old.artifact)
     assert.equal(sdk.recoverRevision(shared).manifest.revisionId,old.manifest.revisionId)
     const restored=await page.evaluate(text=>window.dd.recover(text),shared)
     assert.equal(restored.revisionId,old.manifest.revisionId)
     count++
    }
   }
  }
  console.log(count,'prior label revisions recovered and new Studio exports matched')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
