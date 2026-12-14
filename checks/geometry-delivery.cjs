const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('../sdk/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const sdk=require(path.resolve(process.argv[2]||'sdk'));
const out=path.resolve(process.argv[3]||'output/handles','studies');
fs.mkdirSync(out,{recursive:true});
const drawings={
 detail:'cut(sphere(5),plane(2,1,2,9)).linked.inverse.detail(3).measure',
 cycloid:'locus(cycloid,1,2)', envelope:'envelope(-2*t,1,t^2)',
 pythagorean:'proof(pythagorean).details()',area:'proof(triangleArea).details()',
 altitudes:'def(alt,X,Y,P);H=foot(P,X,Y);segment(P,H).dash;end()\nA=(-3,0);B=(1,0);C=drag(-2,1);D=(1,3)\nuse(alt,L,A,B,C);use(alt,R,B,D,C);segment(A,B);segment(B,D);move(C,-1,2)'
};
(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({offline:true,viewport:{width:960,height:360}});
  const failures=[];
  p.on('pageerror',e=>failures.push(e.message));
  const studio=await b.newPage({offline:true});
  await studio.goto(pathToFileURL(path.resolve('sdk/output/studio/index.html')).href);
  for(const [name,input] of Object.entries(drawings)){
   fs.writeFileSync(path.join(out,name+'.dd'),input+'\n');
   for(const format of ['static','interactive','animated']){
    const rev=sdk.createRevision(input,{theme:'dark',format:format+'-svg'});
    const svg=sdk.shareRevision(rev.manifest,rev.artifact);
    const file=path.join(out,name+'-'+format+'.svg');
    fs.writeFileSync(file,svg);
    assert.equal(await studio.evaluate(async s=>(await window.dd.recover(s)).input,svg),input);
    await p.goto(pathToFileURL(file).href);
    assert.equal(await p.locator('parsererror').count(),0);
    if(format==='animated'){
     assert.equal(await p.locator('script').count(),0);
     const shot=async t=>{await p.evaluate(time=>{const r=document.documentElement;r.pauseAnimations();r.setCurrentTime(time)},t);return p.screenshot()};
     assert.ok(!(await shot(.1)).equals(await shot(3.2)),name+' animation');
    }
    if(name==='detail'&&format==='interactive'){
     const state=()=>p.evaluate(()=>['viewBox','data-height'].map(k=>document.documentElement.getAttribute(k)));
     const initial=await state();
     await p.screenshot({path:path.join(out,'detail.png')});
     await p.mouse.move(824,180);await p.mouse.wheel(0,-200);
     await p.waitForFunction(()=>+document.querySelector('[data-detail]').dataset.detail>3,null,{timeout:2000});
     assert.deepEqual(await state(),initial);
     await p.keyboard.press('ArrowDown');
     await p.waitForFunction(()=>+document.documentElement.dataset.height<3);
     await p.keyboard.press('Home');
     await p.waitForFunction(()=>+document.querySelector('[data-detail]').dataset.detail===3);
     assert.deepEqual(await state(),initial);
    }
    assert.deepEqual(failures,[]);
   }
   console.log('PASS',name,'three formats, Studio recovery and offline playback');
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1});
