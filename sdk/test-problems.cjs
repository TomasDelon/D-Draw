const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const engine=require('playwright')[process.env.STUDIO_BROWSER||'chromium'];
const {cycle,problems,readStudy}=require('./studies.cjs');
const {createRevision,recoverRevision}=require('./revision.cjs');
async function run(){
 const browser=await engine.launch({executablePath:engine.name()==='chromium'?process.env.CHROMIUM_PATH:undefined});
 try{
  console.log(engine.name(),browser.version());
  const page=await browser.newPage({viewport:{width:1080,height:800}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route(/^https?:/,r=>{errors.push(r.request().url());return r.abort()});
  await page.goto(pathToFileURL(path.resolve(__dirname,'output/studio/index.html')).href);
  let count=0;
  for(const {key,mode} of [...cycle,...problems]){
   const source=readStudy(key);
   const modes=source.startsWith('space()')?['static-svg','interactive-svg','animated-svg']:[mode];
   for(const format of modes)for(const theme of ['light','dark']){
    const r=await page.evaluate(a=>dd.compile(...a),[source,format,theme]);
    const expected=createRevision(source,r.options);
    if(expected.artifact!==r.svg){
     const n=Array.from(r.svg).findIndex((c,i)=>c!==expected.artifact[i]);
     throw Error(key+' '+format+' mismatch '+n+' '+JSON.stringify([r.svg.slice(n-30,n+80),expected.artifact.slice(n-30,n+80)]));
    }
    assert.equal(recoverRevision(r.portable).manifest.revisionId,expected.manifest.revisionId);
    const recovered=await page.evaluate(s=>dd.recover(s),r.portable);
    assert.equal(recovered.input,source);
    count++;
   }
   console.log('PASS',key);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',count,'paired render and import checks');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
