// The downloadable editor must agree with the SDK byte for byte in Chromium.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const {createRevision,recoverRevision}=require('./revision.cjs');
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1200,height:850}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await page.goto(pathToFileURL(path.join(__dirname,'output/studio/index.html')).href);
  const items=require('./examples/studies/index.json');
  for(const {key} of items){
   const source=fs.readFileSync(path.join(__dirname,'examples/studies/'+key+'.dd'),'utf8').trim();
   for(const theme of ['light','dark'])for(const format of ['static-svg','interactive-svg','animated-svg']){
    const result=await page.evaluate(({source,format,theme})=>window.dd.compile(source,format,theme),{source,format,theme});
    const expected=createRevision(source,result.options);
    if(expected.artifact!==result.svg){
     const n=Array.from(result.svg).findIndex((c,i)=>c!==expected.artifact[i]);
     throw Error(key+' '+format+' mismatch at '+n+' '+JSON.stringify([result.svg.slice(n-30,n+80),expected.artifact.slice(n-30,n+80)]));
    }
    const original=recoverRevision(result.portable);
    assert.deepEqual(original,expected);
    assert.equal(original.manifest.artifact.format,format);
   }
   console.log('PASS',key);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS offline editor and portable round trips',items.length*6);
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
