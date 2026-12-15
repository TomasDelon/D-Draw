const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const {pathToFileURL}=require('node:url')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const before=require(resolve(process.argv[2]))
const {chromium}=require('../sdk/node_modules/playwright')
const sources=require('../sdk/test-network-design.cjs')
const mixed='S=sphere(2);show(S);F=plot(x^2,-1,1);show(F)'
const panels='panels()\nS=sphere(2);show(S)\n---\nF=plot(x^2,-1,1);show(F)'
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  await page.goto(pathToFileURL(resolve('sdk/output/studio/index.html')).href)
  let current=0,recovered=0
  for(const s of [...sources,require('../sdk/test-notation.cjs').source,panels,mixed]){
   for(const format of ['static-svg','interactive-svg','animated-svg']){
    if(s===panels&&format!=='static-svg'||s===sources[0]&&format==='animated-svg')continue
    for(const theme of ['light','dark']){
     if(s!==mixed){
      const result=await page.evaluate(([s,f,t])=>window.dd.compile(s,f,t),[s,format,theme])
      const expected=sdk.createRevision(s,result.options).artifact; if(expected!==result.svg){const i=Array.from(expected).findIndex((c,j)=>c!==result.svg[j]);throw Error(JSON.stringify([s.slice(0,12),i,expected.slice(i-25,i+60),result.svg.slice(i-25,i+60)]))}
      current++
     }
     if(s===panels)continue
     const old=before.createRevision('math(.5,.2,"x^2={a}/{b}");'+s,{format,theme})
     console.log("checking",s.slice(0,19),format,theme)
     const restored=await page.evaluate(text=>window.dd.recover(text),before.shareRevision(old.manifest,old.artifact))
     assert.equal(restored.revisionId,old.manifest.revisionId)
     recovered++
    }
   }
  }
  console.log(current,'Studio exports equal the package and',recovered,'older SVG revisions recovered offline')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
