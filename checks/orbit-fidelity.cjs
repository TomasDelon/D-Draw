// Compare browser rasterizations of the live material and the unbatched
// static SVG at the same camera. No scripts or pixel data enter the export.
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('../sdk/node_modules/playwright');
const sdk=require(path.resolve(process.argv[2]||'sdk'));
const out=path.resolve('output/speed/fidelity');
fs.mkdirSync(out,{recursive:true});
const cases={
 sphere:'sphere(1)',torus:'torus(2,.7).u(0)',wave:'surface(sin(x)*cos(y),-pi,pi)',wire:'torus(2,.7).wireframe',
 trefoil:'curve3((2+cos(3*t))*cos(2*t),(2+cos(3*t))*sin(2*t),sin(3*t),0,2*pi).tube(.2)',
 lissajous:'curve3(sin(3*t+.4),sin(4*t),sin(5*t+.9),0,2*pi).tube(.04)',
 helix:'curve3(cos(t),sin(t),t/5,0,6*pi).tube(.08)'
};
const angles=[[0,90],[0,-90],[0,0],[30,12],[-40,58],[112,6],[-120,35],[0,135]];
const image=(name,n)=>execFileSync('ffmpeg',['-v','error','-i',path.join(out,name+'-%d.png'),'-frames:v',String(n),'-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:24e6});
(async()=>{
 const browser=await chromium.launch();
 const records=[];
 try{
  // The neighbouring rings at this crossing used to be painted in reverse.
  const dense='curve3(sin(t),sin(2*t),.04*t,0,20*pi).tube(.035)';
  const probe=await browser.newPage({offline:true,viewport:{width:520,height:300}});
  const samples=[];
  for(const mode of ['static','interactive']){
   const view=mode==='static'?'12.087072284620291,-10.209261325097998':'-40,58';
   const {svg}=sdk.generateDiagram(dense+'.view('+view+')',{format:mode+'-svg',theme:'dark'});
   await probe.setContent('<style>body{margin:0}svg{display:block;width:100%}</style>'+svg);
   if(mode==='interactive'){
    await probe.mouse.move(260,150);await probe.mouse.down();await probe.mouse.move(160,25);
   }
   for(const stage of mode==='static'?['still']:['held','released']){
    if(stage==='released')await probe.mouse.up();
    await probe.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await probe.screenshot({path:path.join(out,'crossing-'+samples.length+'.png')});
    samples.push(stage);
   }
  }
  await probe.close();
  const pixels=image('crossing',3);
  const rgb=samples.map((_,i)=>Array.from(pixels.subarray(((300*i+88)*520+336)*3,((300*i+88)*520+337)*3)));
  console.log('crossing',rgb);
  assert.ok(rgb[0][1]>40&&rgb[0][1]<80&&rgb.every(p=>p.every((v,i)=>Math.abs(v-rgb[0][i])<5)));
  for(const [name,source] of Object.entries(cases)){
   const page=await browser.newPage({offline:true,viewport:{width:728,height:420}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   for(const [i,[az,el]] of angles.entries()){
    for(const mode of ['static','interactive']){
     const {svg}=sdk.generateDiagram(source+'.view('+az+','+el+')',{format:mode+'-svg',theme:i%2?'light':'dark'});
     await page.setContent('<style>body{margin:0}svg{display:block;width:100%}</style>'+svg);
     await page.screenshot({path:path.join(out,name+mode+'-'+i+'.png')});
    }
   }
   assert.deepEqual(errors,[]);
   await page.close();
   const still=image(name+'static',angles.length),live=image(name+'interactive',angles.length);
   const length=728*420*3;
   assert.equal(still.length,angles.length*length);assert.equal(live.length,still.length);
   for(const [i,view] of angles.entries()){
    let sum=0,large=0,max=0;
    for(let k=i*length;k<(i+1)*length;k++){
     const delta=Math.abs(still[k]-live[k]);sum+=delta;max=Math.max(max,delta);if(delta>45)large++;
    }
    records.push({name,view,mean:sum/length,max,large});
   }
   console.log(name,records.slice(-angles.length).map(x=>[+x.mean.toFixed(3),x.max,x.large]));
  }
  fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(records,null,2));
  assert.ok(records.every(r=>r.mean<.5),'Check material differences');
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
