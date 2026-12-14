// Run from the repository with either the checkout or an unpacked SDK.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const target=path.resolve(process.argv[2]||'sdk');
const sdk=require(target);
const {readStudy,studies}=require(path.join(target,'studies.cjs'));
const out=path.resolve(process.argv[3]||'output/b','figures');
const {chromium}=require('../sdk/node_modules/playwright');
const {pathToFileURL}=require('node:url');
async function test(){
 const browser=await chromium.launch();
 try{
  const studio=await browser.newPage({offline:true});
  await studio.goto(pathToFileURL(path.resolve('sdk/output/studio/index.html')).href);
  const p=await browser.newPage({offline:true});
  const errors=[];
  for(const page of [p,studio])page.on('pageerror',e=>errors.push(e.message));
  const keys=studies.filter(o=>/^cycle-(local-|level-|maplab-)|^physicslab-|^(sine-jet|punctured-curve|oblique-sphere|ring-section)$/.test(o.key)).map(o=>o.key);
  assert.equal(keys.length,32);
  for(const key of keys){
   const source=readStudy(key);
   const dir=path.join(out,key);
   fs.mkdirSync(dir,{recursive:true});
   fs.writeFileSync(path.join(dir,key+'.dd'),source+'\n');
   const sizes=[];
   for(const theme of ['dark','light']){
    for(const mode of ['static','interactive','animated']){
     const format=mode+'-svg';
     const revision=sdk.createRevision(source,{theme,format});
     const svg=sdk.shareRevision(revision.manifest,revision.artifact);
     assert.equal(sdk.recoverRevision(svg).manifest.source.input,source);
     if(mode!=='interactive')assert.doesNotMatch(svg,/<script/);
     if(mode==='animated')assert.match(svg,/<animate/);
     const file=path.join(dir,theme+'-'+mode+'.svg');
     fs.writeFileSync(file,svg);
     if(theme==='dark'){
      const recovered=await studio.evaluate(async svg=>(await dd.recover(svg)).revisionId,svg);
      assert.equal(recovered,revision.manifest.revisionId,key+' Studio');
      sizes.push(Buffer.byteLength(svg));
     }
     if(mode==='static')continue;
     const width=theme==='dark'?720:360;
     await p.setViewportSize({width,height:width/2});
     await p.goto(pathToFileURL(file).href);
     assert.equal(await p.locator('parsererror,button,foreignObject,input').count(),0,key);
     if(mode==='animated'){
      await p.evaluate(()=>document.documentElement.pauseAnimations());
      for(const seconds of [.01,1.51,3.01,5.99]){
       const count=await p.evaluate(time=>{
        const svg=document.documentElement;
        svg.setCurrentTime(time);
        const frames=svg.querySelectorAll('[data-fps]>g[visibility]');
        return frames.length?[...frames].filter(g=>getComputedStyle(g).visibility==='visible').length:1;
       },seconds);
       assert.equal(count,1,key+' at '+seconds);
      }
     }else{
      const current=()=>p.evaluate(()=>document.querySelector('[data-lab]')?.innerHTML);
      const initial=await current();
      await p.mouse.click(width*.5,width*.25);
      await p.keyboard.press('ArrowRight');
      if(initial){
       assert.ok(await p.evaluate(()=>Number(document.documentElement.getAttribute('data-phase'))>0),key);
       await p.keyboard.press('Home');
       assert.ok(initial===await current(),key+' reset');
      }
      await p.screenshot({path:path.join(dir,theme+'.png')});
     }
     assert.deepEqual(errors,[]);
    }
   }
   console.log(key,...sizes);
  }
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e.message.slice(0,240),e.stack.split('\n').slice(-4).join('\n').slice(-500));process.exitCode=1});
