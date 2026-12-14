const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../sdk/node_modules/playwright');
const target=path.resolve(process.argv[2]||'sdk');
const sdk=require(target);
const out=path.resolve(process.argv[3]||'output/interaction');
(async()=>{
 const browser=await chromium.launch();
 try{
  const p=await browser.newPage({offline:true,viewport:{width:720,height:360}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const open=file=>p.goto(pathToFileURL(file).href);
  await open('sdk/output/studio/index.html');
  for(const manifest of require('./fixtures/geometry-b-interactions.json')){
   const {artifact}=sdk.rebuildRevision(manifest);
   const id=await p.evaluate(async svg=>(await dd.recover(svg)).revisionId,sdk.shareRevision(manifest,artifact));
   assert.equal(id,manifest.revisionId);
  }
  console.log('PASS Studio recovery of twelve historical B artifacts');
  await open(path.join(out,'Start.html'));
  const all=()=>p.locator('article > svg').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('viewBox')));
  const first=await all();
  assert.equal(first.length,3);
  await p.mouse.move(272,158);await p.mouse.wheel(0,-170);
  await p.waitForFunction(()=>document.querySelector('article > svg').viewBox.baseVal.width<720);
  assert.deepEqual((await all()).slice(1),first.slice(1));
  console.log('PASS inline camera isolation');
  const files=fs.readdirSync(path.join(out,'figures'));
  assert.equal(files.length,32);
  for(const key of files){
   for(const theme of ['dark','light']){
    const file=path.join(out,'figures',key,theme+'-interactive.svg');
    await open(file);
    const box=()=>p.evaluate(()=>document.documentElement.viewBox.baseVal.width);
    const before=await box();
    await p.mouse.move(321,172);await p.mouse.wheel(0,-200);
    await p.waitForFunction(w=>document.documentElement.viewBox.baseVal.width<w,before,{timeout:2500});
    await p.evaluate(()=>document.documentElement.focus());
    await p.keyboard.press('Home');
    assert.equal(await box(),before);
   }
   console.log('PASS both themes wheel and reset',key);
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,200),e.stack.split('\n').slice(-2));process.exitCode=1});
