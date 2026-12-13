// Feed prior portable files to the NEW editor and SDK, without regenerating them.
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('../sdk/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const {recoverRevision}=require('../sdk/revision.cjs');
async function run(){
 const root=path.resolve(process.argv[2]);
 const files=require(path.join(root,'exports.json')).filter(item=>item.revision);
 assert.ok(files.length>0);
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({offline:true});
  await page.goto(pathToFileURL(path.resolve(__dirname,'../sdk/output/studio/index.html')).href);
  for(const entry of files){
   const svg=fs.readFileSync(path.join(root,entry.file),'utf8');
   assert.equal(recoverRevision(svg).manifest.revisionId,entry.revision,entry.file);
   const id=await page.evaluate(async svg=>(await window.dd.recover(svg)).revisionId,svg);
   assert.equal(id,entry.revision,entry.file);
  }
  console.log('PASS',files.length,'previous files recovered in current SDK and Studio');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
