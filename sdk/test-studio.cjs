// The downloadable editor must agree with the SDK byte for byte in the selected browser.
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const engine=require('playwright')[process.env.STUDIO_BROWSER||'chromium'];
const {createRevision,reviseRevision,shareRevision,recoverRevision}=require('./revision.cjs');
async function run(){
 const browser=await engine.launch({executablePath:engine.name()==='chromium'?process.env.CHROMIUM_PATH:undefined});
 console.log(engine.name(),browser.version());
 try{
  const page=await browser.newPage({offline:engine.name()!=='webkit',viewport:{width:1200,height:850}});
  const errors=[];
  await page.route(/^https?:/,route=>route.abort());
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await page.goto(pathToFileURL(path.join(__dirname,'output/studio/index.html')).href);
  const items=require('./examples/studies/index.json');
  for(const {key} of items){
   const source=fs.readFileSync(path.join(__dirname,'examples/studies/'+key+'.dd'),'utf8').trim();
   for(const theme of ['light','dark'])for(const format of ['static-svg','interactive-svg','animated-svg']){
    const result=await page.evaluate(({source,format,theme})=>window.dd.compile(source,format,theme),{source,format,theme});
    const expected=createRevision(source,result.options);
    assert.deepEqual(result.warnings,[],key+' must fit its declared controls');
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
  // Real CLI defaults omit theme and enable gzip. A subsequent edit has a parent.
  for(const input of ['A=drag(0,0);B=(1,1);vector(A,B);move(A,1,1)','cut(cone(2),1)','liveMath();C=drag(0,0);names()']){
   const base=createRevision(input);
   const child=reviseRevision(base.manifest,[{op:'add',path:'/options/theme',value:'dark'}]);
   for(const {artifact,manifest} of [base,child]){
    const text=shareRevision(manifest,artifact);
    const recovered=await page.evaluate(text=>window.dd.recover(text),text);
    assert.equal(recovered.revisionId,manifest.revisionId);
    const saved=await page.evaluate(r=>window.dd.compile(r.input,r.format,r.theme,r.revisionId),recovered);
    assert.equal(recoverRevision(saved.portable).manifest.parentRevisionId,manifest.revisionId);
    const error=await page.evaluate(async t=>{
     try{await window.dd.recover(t)}catch(e){return e.message}
    },text.replace('<title>','<title>edit'));
    assert.match(error,/Cannot reproduce.*revision metadata/);
   }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS offline editor and portable round trips',items.length*6);
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
