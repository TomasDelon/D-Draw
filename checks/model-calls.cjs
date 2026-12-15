'use strict'
const {chromium}=require('../sdk/node_modules/playwright')
const {pathToFileURL}=require('node:url')
const sdk=require('../sdk')
const assert=require('node:assert/strict')
const setup='model();A=dot(0,0);B=dot(1,2);'
async function run(){
 const browser=await chromium.launch()
 try{
  const page=await browser.newPage({offline:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(pathToFileURL(__dirname+'/../sdk/output/studio/index.html').href)
  const compile=(input,format='static-svg')=>page.evaluate(async({input,format})=>{
   try{return await window.dd.compile(input,format,'dark')}
   catch(e){return {error:e.diagnostic}}
  },{input,format})
  for(const src of [setup+'show(interval(A,B,.1,us),block(A,.3,.2,.4))',setup+'show(A,B,vector(A,B))',setup+'V=vector(A,B);show(A,B,V)','model();G=graph(x+y,-1,1);show(G);light(0,0,2)']){
   for(const format of ['static-svg','interactive-svg']){
    const result=await compile(src,format)
    assert.equal(result.svg,sdk.createRevision(src,result.options).artifact)
   }
  }
  for(const src of [setup+'show(interval(A,B,.1,bad))',setup+'show(block(A,2))',setup+'show(coil(A,Missing,5,.1))',setup+'show(A,vectr(A,B))',setup+'show(A,\n vector(A,Missing).ink)',setup+'V=vector(A,B);L=vector(A,V);show(L)',setup+'show(A);orbitCamera(0,1)',setup+'V=vector(A,-1);show(V)',setup+'show(A,vector(A,1.5))']){
   const {error}=await compile(src)
   assert(error)
   assert.deepEqual(error,sdk.diagnoseDrawing(src))
  }
  assert.deepEqual(errors,[])
  console.log('Eight Studio exports and nine model diagnostics matched the SDK offline')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
