// Run only after the assigned author has finished. All output stays private.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../sdk/node_modules/playwright');
const base=path.resolve(__dirname,process.env.DDRAW_TRIAL==='speed'?'../output/speed':'../output/finish');
const [arm,model]=process.argv.slice(2);
assert.ok(['candidate','reference'].includes(arm)&&['sol','terra'].includes(model));
const lib=path.join(base,arm,'package'),sdk=require(lib);
const dir=path.join(base,'trials',arm,model),out=path.join(base,'grading',arm,model);
fs.mkdirSync(out,{recursive:true,mode:0o700});
const read=f=>fs.readFileSync(f,'utf8');
const tasks=require(process.env.DDRAW_TRIAL==='speed'?'../output/speed/sealed/prompts.json':'../output/geometry/sealed/prompts.json').filter(t=>
 (Number(t.id.slice(2))<=(t.cohort==='core'?20:10))===(model==='sol'));
const traffic=read(path.join(dir,'traffic.jsonl')).trim().split('\n').map(l=>JSON.parse(l));
const enc=require('js-tiktoken').getEncoding('o200k_base');
const tokens=s=>enc.encode(s,[],[]).length;
const costs={guide:0,instructions:0,commands:0,returned:0,submitted:0,turns:traffic.length};
for(const entry of traffic){
 const {command,args,text}=entry;
 costs.commands+=tokens(['node','checks/qualification-turn.cjs',arm,model,command,...args].join(' '));
 costs[command==='guide'||command==='help'?'guide':'returned']+=tokens(text);
 if(args.length===2)costs.submitted+=tokens(args[1]);
}
const math=(s,p)=>sdk.sampleDrawing(s,p,{theme:'dark'}).observations;
const compare=require('./compare-decoded.cjs');
(async()=>{
 const browser=await chromium.launch();
 const records=[];
 try{
  const page=await browser.newPage({offline:true});
  page.setDefaultTimeout(4500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('external request')});
  for(const task of tasks){
   const {id,mode}=task;
   for(const phase of ['first','fix','edit']){
    const key=id+'-'+phase,record=path.join(dir,key+'.json');
    if(!fs.existsSync(record)){if(phase==='fix')continue;throw Error('Missing '+key)}
    const {source,ok,error}=JSON.parse(read(record));
    const r={id,phase,mode,source,tokens:tokens(source),compiled:ok,error,rendered:false};
    records.push(r);
    if(!ok)continue;
    const folder=path.join(out,key);fs.mkdirSync(folder,{recursive:true});
    try{
     errors.length=0;
     const artifact=read(path.join(dir,key+'.svg'));
     const round=sdk.recoverRevision(artifact);
     assert.equal(round.manifest.source.input,source);
     r.recovered=true;
     const observations={};
     for(const q of mode==='static'?[0]:[0,.25,.5,.75,1]){
      try{observations[q]=math(source,q)}catch(e){r.sampleError=e.message.slice(0,160)}
     }
     fs.writeFileSync(path.join(folder,'world.json'),JSON.stringify(observations));
     for(const theme of ['dark','light']){
      const {artifact:svg}=sdk.createRevision(source,{format:mode+'-svg',theme});
      if(mode!=='interactive')assert.doesNotMatch(svg,/<script\b/);
      const file=path.join(folder,theme+'.svg');
      fs.writeFileSync(file,svg);
      await page.goto(pathToFileURL(file).href);
      assert.equal(await page.locator('parsererror').count(),0);
      if(mode==='animated')await page.evaluate(()=>document.documentElement.pauseAnimations());
      const ratio=await page.evaluate(()=>{const v=document.documentElement.viewBox.baseVal;return v.height/v.width});
      for(const width of [365,720]){
       await page.setViewportSize({width,height:Math.round(width*ratio)});
       await page.screenshot({path:path.join(folder,theme+width+'.png')});
      }
      if(mode==='animated'){
       const shots=[];
       for(const q of [0,.25,.5,.75,1]){
        await page.evaluate(t=>document.documentElement.setCurrentTime(t),q*require(path.join(lib,'motion.cjs')).drawingSampler(source).seconds);
        shots.push(await page.screenshot({path:path.join(folder,theme+'-t'+q+'.png')}));
       }
       assert.ok(shots.some(s=>!s.equals(shots[0])),'no motion observed');
      }
      if(mode==='interactive'){
       const w=await page.evaluate(()=>document.documentElement.viewBox.baseVal.width);
       await page.mouse.move(150,90);await page.mouse.wheel(0,-110);await page.waitForTimeout(70);
       r.zoom=await page.evaluate(()=>document.documentElement.viewBox.baseVal.width)<w;
       await page.keyboard.press('Home');
      }
      await page.setViewportSize({width:1200,height:Math.round(1200*ratio)});
      await page.goto('about:blank');
      await page.setContent('<style>body{margin:0}</style><img width="1200" src="data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64')+'">');
      await page.locator('img').evaluate(i=>i.decode());
      await page.screenshot({path:path.join(folder,theme+'-image.png')});
     }
     if(mode==='animated')r.frames=await compare(lib,source,folder);
     assert.deepEqual(errors,[]);
     r.rendered=true;
    }catch(e){r.failure=e.message.slice(0,200)}
    console.log(key,r.rendered,r.failure||'');
   }
  }
  fs.writeFileSync(path.join(out,'evidence.json'),JSON.stringify({costs,records},null,2));
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,200));process.exitCode=1});
