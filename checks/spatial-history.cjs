const assert=require('node:assert/strict')
const old=require(process.env.DDRAW_REFERENCE||'../output/polish/build/package')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const {['Two spheres']:source}=require('../sdk/examples/verification/spatial-tools.json')
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=old.createRevision(source,{format,theme:'dark'})
 assert.ok(sdk.rebuildRevision(r.manifest).artifact===r.artifact,format)
}
async function checkStudio(){
 const {chromium}=require('../sdk/node_modules/playwright')
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  await page.goto(require('node:url').pathToFileURL('sdk/output/studio/index.html').href)
  for(const format of ['static-svg','interactive-svg','animated-svg']){
   const r=old.createRevision(source,{format,theme:'dark'})
   const file=old.shareRevision(r.manifest,r.artifact)
   assert.equal(await page.evaluate(async svg=>(await window.dd.recover(svg)).input,file),source)
  }
 }finally{await browser.close()}
}
checkStudio().catch(e=>{console.error(e.stack.slice(0,350));process.exitCode=1})
