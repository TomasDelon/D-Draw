const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync:run}=require('node:child_process');
const {chromium}=require('../sdk/node_modules/playwright');
const pack=path.resolve(process.argv[2]||'sdk'),sdk=require(pack);
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'dd-playback-'));
const ff=(args,input)=>run('ffmpeg',['-v','error',...args,'-pix_fmt','rgb24','-f','rawvideo','-'],{input,maxBuffer:40e6});
const mae=(a,b)=>{
 assert.equal(a.length,b.length);
 let d=0;for(let i=0;i<a.length;i++)d+=Math.abs(a[i]-b[i]);return d/a.length;
};
(async()=>{
 const browser=await chromium.launch();
 try{
  for(const [name,source,n] of [['slide','A=(0,0);B=(6,0);P=slide(A,B,.2);segment(A,B);move(P,.8);time(2)',20],['cut','cut(sphere(2),1).radius',60]]){
   const file=path.join(dir,name+'.gif');
   run(process.execPath,[path.join(pack,'generate-cli.cjs'),'gif',source,file,'320','10']);
   const {frames,streams:[{height}]}=JSON.parse(run('ffprobe',['-v','error','-show_entries','stream=height:frame=pts_time','-of','json',file]));
   assert.equal(frames.length,n);
   frames.forEach((f,i)=>assert.ok(Math.abs(+f.pts_time-i/10)<1e-5));
   const page=await browser.newPage({offline:true,viewport:{width:320,height}});
   const gif=ff(['-i',file]),stride=320*height*3;
   const frame=i=>gif.subarray(i*stride,(i+1)*stride);
   const load=svg=>page.goto('data:image/svg+xml;base64,'+Buffer.from(svg).toString('base64'));
   const screenshot=async()=>ff(['-i','pipe:0'],await page.screenshot());
   const sampler=sdk.compileSampler(source);
   const indices=[0,1,Math.floor(n/4),n/2,n-1];
   const expected=[];
   for(const i of indices){
    await load(sampler(i/n).svg);expected.push(await screenshot());
   }
   await load(sdk.createRevision(source,{format:'animated-svg'}).artifact);
   const errors=[];
   for(const [j,i] of indices.entries()){
    await page.evaluate(t=>{document.documentElement.pauseAnimations();document.documentElement.setCurrentTime(t)},i/10);
    const actual=await screenshot();
    errors.push([mae(actual,frame(i)),mae(actual,expected[j])]);
   }
   const seam=mae(frame(n-1),frame(0)),peak=Math.max(...Array.from({length:n-1},(_,i)=>mae(frame(i),frame(i+1))));
   console.log(name,{errors,seam,peak});
   assert.ok(seam<=peak+.1);
   assert.ok(errors.every(([gif,still])=>gif<3&&still<2));
   await page.close();
  }
 }finally{await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e.message.slice(0,320));process.exitCode=1});
