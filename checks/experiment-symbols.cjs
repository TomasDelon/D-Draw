const assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const {createRevision,shareRevision}=require('../sdk');
(async()=>{
 const browser=await chromium.launch();
 try{
  const page=await browser.newPage({offline:true});
  await page.goto(pathToFileURL(require('node:path').resolve('sdk/output/studio/index.html')).href);
  for(const source of ['A=drag(0,0).above;symbol(A,x_1);x(A)','A=drag(0,0);B=(1,2);segment(A,B);symbol(B,r)']){
   for(const format of ['static-svg','interactive-svg']){
    const rev=createRevision(source,{theme:'dark',format,compress:false});
    const svg=shareRevision(rev.manifest,rev.artifact);
    const actual=await page.evaluate(async ({source,format})=>(await dd.compile(source,format,'dark')).svg,{source,format});
    if(actual!==rev.artifact){
     let i=0;while(actual[i]===rev.artifact[i])i++;
     throw Error('Mismatch '+i+' '+actual.slice(i,i+85)+' vs '+rev.artifact.slice(i,i+85));
    }
    assert.equal(await page.evaluate(async svg=>(await dd.recover(svg)).input,svg),source);
   }
  }
  console.log('PASS Studio and SDK symbols');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,240));process.exitCode=1});
