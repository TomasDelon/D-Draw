// Compare decoded GIFs with the corresponding freshly sampled vector frames.
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]);
const {drawingSampler}=require(path.join(root,'sdk/motion.cjs'));
const {readStudy}=require(path.join(root,'sdk/studies.cjs'));
const pixels=(...args)=>execFileSync('ffmpeg',['-v','error',...args,'-pix_fmt','rgba','-f','rawvideo','pipe:1'],{maxBuffer:128*1024*1024});
function distance(a,b){
 let error=0,ink=0;
 for(let i=0;i<a.length;i+=4){
  for(let k=0;k<3;k++){
   const x=(255-a[i+k])*a[i+3]/255,y=(255-b[i+k])*b[i+3]/255;
   error+=Math.abs(x-y);
   ink+=Math.max(x,y);
  }
 }
 assert(ink>0);
 return +(error/ink).toFixed(4);
}
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'frames-'));
try{
 const frame=path.join(temp,'reference.svg');
 for(const name of fs.readdirSync(path.join(root,'gif')).filter(n=>n.endsWith('.gif'))){
  const file=path.join(root,'gif',name);
  const {width,height}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=width,height','-of','json',file])).streams[0];
  const sampler=drawingSampler(readStudy(name.slice(0,-4)));
  const decoded=pixels('-i',file,'-fps_mode','passthrough');
  const size=width*height*4,n=decoded.length/size;
  assert(Number.isInteger(n)&&n>=4);
  const indices=[0,Math.floor(n/4),Math.floor(n/2),n-1];
  const scores=indices.map(i=>{
   const xml=sampler.sample(i/n).svg.replace(/^<svg[^>]*>/,"$&<rect width=\"100%\" height=\"100%\" fill=\"white\"/>").replace(/^<svg\b([^>]*)>/,(_,attrs)=>'<svg'+attrs.replace(/\s(?:width|height)="[^"]*"/g,'')+' width="'+width+'" height="'+height+'">');
   fs.writeFileSync(frame,xml);
   const ref=pixels('-c:v','librsvg','-i',frame,'-frames:v','1');
   assert.equal(ref.length,size);
   return indices.map(j=>distance(ref,decoded.subarray(j*size,(j+1)*size)));
  });
  const errors=scores.map((row,i)=>row[i]);
  const margin=scores.map((row,i)=>+(row[i]-Math.min(...row)).toFixed(4));
  assert(margin.every(value=>value===0),name+" decoded at the wrong phase");
  console.log(JSON.stringify({name,n,indices,errors,margin}));
 }
}finally{fs.rmSync(temp,{recursive:true,force:true})}
