const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('../sdk/node_modules/playwright');
const {pathToFileURL}=require('node:url');
const sdk=require(path.resolve(process.argv[2]||'sdk'));
const out=path.resolve(process.argv[3]||'output/handles','camera');
fs.mkdirSync(out,{recursive:true});
const base='cut(sphere(5),3).linked.inverse.radius.view(-50,25)';
const movie=base+'.orbit(75,65,2).hold(.5).sweep(5,1.5).hold(.5).sweep(-3,2)';
const turn=base+'.orbit(-360,0,4).loop';
(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({offline:true,viewport:{width:716,height:360}});
  const failures=[];
  p.on('pageerror',e=>failures.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))failures.push(r.url())});
  const studio=await b.newPage({offline:true});
  await studio.goto(pathToFileURL(path.resolve('sdk/output/studio/index.html')).href);
  for(const [name,input] of [['section',movie],['turn',turn]]){
   fs.writeFileSync(path.join(out,name+'.dd'),input+'\n');
   for(const format of ['static','interactive','animated']){
    const rev=sdk.createRevision(input,{theme:'dark',format:format+'-svg'});
    const svg=sdk.shareRevision(rev.manifest,rev.artifact);
    const file=path.join(out,name+'-'+format+'.svg');
    fs.writeFileSync(file,svg);
    const restored=await studio.evaluate(async s=>(await window.dd.recover(s)).input,svg);
    assert.equal(restored,input);
    await p.goto(pathToFileURL(file).href);
    assert.equal(await p.locator('parsererror').count(),0);
    if(format==='interactive'){
     const body=()=>p.locator('[data-body]').innerHTML();
     const original=await body();
     await p.mouse.move(64,58);await p.mouse.down();await p.mouse.move(130,100);await p.mouse.up();
     await p.waitForFunction(old=>document.querySelector('[data-body]').innerHTML!==old,original,{timeout:2000});
    }
    if(format!=='animated')continue;
    assert.doesNotMatch(svg,/<script/);
    const seconds=name==='turn'?4:6.5;
    for(const time of name==='turn'?[0,1.5,4,4.5]:[0,.25,2,2.25,3,3.75,4,4.25,5,6.5,7]){
     const phase=name==='turn'?time%4/4:Math.min(1,time/seconds);
     const expected=sdk.sampleDrawing(input,phase,{theme:'dark'});
     const values=await p.evaluate(({time,ref})=>{
      const root=document.documentElement;
      root.pauseAnimations();root.setCurrentTime(time+.001);
      const visible=[...root.children].filter(e=>e.localName==='g'&&getComputedStyle(e).display!=='none');
      const nodes=visible.flatMap(g=>[...g.children]).filter(el=>el.localName!=='animate'&&el.localName!=='set');
      const target=new DOMParser().parseFromString(ref,'image/svg+xml');
      const actual=nodes.flatMap(g=>[...g.querySelectorAll('path,ellipse,polygon,circle')]);
      const reference=[...target.querySelectorAll('path,ellipse,polygon,circle')];
      return [actual.length,reference.length,actual.every((e,i)=>e.isEqualNode(reference[i]))];
     },{time,ref:expected.svg});
     assert.equal(values[0],values[1],name+' layer count '+time);
     assert.ok(values[2],name+' phase '+time);
     if(name==='section'&&[0,2,4,6.5].includes(time))await p.screenshot({path:path.join(out,'at-'+time+'.png')});
    }
    const data='data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64');
    await p.goto('about:blank');
    await p.setContent('<style>body{margin:0}</style><img width="716" src="'+data+'">');
    await p.locator('img').evaluate(i=>i.decode());
    const a=await p.screenshot();await p.waitForTimeout(330);assert.ok(!a.equals(await p.screenshot()));
    console.log('PASS',name,'document, image, live orbit, Studio and frame geometry');
   }
  }
  assert.deepEqual(failures,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,200),e.stack.split('\n').slice(-2));process.exitCode=1});
