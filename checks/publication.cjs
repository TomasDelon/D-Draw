const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(path.resolve(process.argv[2]||'sdk'));
const out=path.resolve(process.argv[3]||'output/finish/publication');
fs.mkdirSync(out,{recursive:true});
const drawings={
 section:'cut(sphere(5),3).linked.inverse.measure(cm,2).sweep(-3,2)',
 trefoil:fs.readFileSync(path.join(__dirname,'parity-sources/trefoil.dd'),'utf8').trim().replace('); show(C)',').tube(.2).view(-40,58); show(C)'),
 helix:'frenet(2*cos(t),2*sin(t),t,0,2*pi,0).accessible()',
 saddle:'tangentPlane((x^2-y^2)/2,-2,2,-2,2,1,1,45,2).accessible()'
};
(async()=>{
 const b=await chromium.launch();
 try{
  const p=await b.newPage({offline:true,viewport:{width:720,height:360}});
  const failures=[];
  p.on('pageerror',e=>failures.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))failures.push(r.url())});
  for(const [name,input] of Object.entries(drawings)){
   fs.writeFileSync(path.join(out,name+'.dd'),input+'\n');
   for(const mode of name==='section'?['screen','dark','print','gray']:['dark']){
    const profile=sdk.publicationProfile(mode);
    const settings=['screen','dark'].includes(mode)?{theme:profile.theme}:{profile};
    for(const format of ['static','interactive','animated']){
     const rev=sdk.createRevision(input,{...settings,format:format+'-svg'});
     const svg=sdk.shareRevision(rev.manifest,rev.artifact);
     assert.equal(sdk.recoverRevision(svg).manifest.revisionId,rev.manifest.revisionId);
     const file=path.join(out,[name,mode,format].join('-')+'.svg');
     fs.writeFileSync(file,svg);
     await p.goto(require('node:url').pathToFileURL(file).href);
     assert.equal(await p.locator('parsererror').count(),0);
     if(format==='static')await p.screenshot({path:file+'.png'});
     if(format!=='interactive')assert.equal(await p.locator('script').count(),0);
     if(name==='section'&&format==='animated'){
      const frames=await p.evaluate(()=>{
       const root=document.documentElement;
       root.pauseAnimations();
       return [0,.5,1,1.5,2.1].map(t=>{
        root.setCurrentTime(t+.0001);
        return [...root.querySelectorAll('text')].filter(el=>el.getBoundingClientRect().width>0)
         .map(el=>[el.textContent,el.getBoundingClientRect().y]);
       });
      });
      assert.deepEqual(frames.map(f=>f[0][0]),['h = 3.00 cm','h = 1.50 cm','h = 0.00 cm','h = −1.50 cm','h = −3.00 cm']);
      assert.equal(new Set(frames.flat().map(f=>f[1])).size,1);
     }
     if(format==='interactive'){
      const before=await p.screenshot();
      await p.mouse.move(170,170);await p.mouse.down();await p.mouse.move(230,216,{steps:6});await p.mouse.up();
      await p.waitForTimeout(100);
      assert.ok(!before.equals(await p.screenshot()),name);
      if(name==='section'){
       assert.ok(await p.locator('text').first().textContent().then(s=>s.includes('cm')));
       if(mode==='gray'){
        const paints=await p.evaluate(()=>[...document.querySelectorAll('path,line,rect,circle')].flatMap(e=>['stroke','fill'].map(k=>getComputedStyle(e)[k])));
        for(const color of paints)if(color.startsWith('rgb(')){
         const [r,g,b]=color.match(/\d+/g);assert.ok(r===g&&g===b,color);
        }
       }
      }
     }
     assert.deepEqual(failures,[]);
    }
    console.log('PASS',name,mode);
   }
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e.message.slice(0,200),e.stack.split('\n').at(-1));process.exitCode=1});
