const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');
const target=path.resolve(process.argv[2]||'sdk');
const {drawingSampler}=require(path.join(target,'motion.cjs'));
const {readStudy}=require(path.join(target,'studies.cjs'));
const out=path.resolve(process.argv[3]||'output/b','figures');
const rgb=args=>execFileSync('ffmpeg',['-v','error',...args,'-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:6e6});
const phases=[0,36,72,115];
let count=0;
for(const key of fs.readdirSync(out)){
 const file=path.join(out,key,'motion.gif');
 if(!fs.existsSync(file))continue;
 const sampler=drawingSampler(readStudy(key),{theme:'dark'});
 const decoded=rgb(['-i',file,'-vf','select='+phases.map(i=>'eq(n\\,'+i+')').join('+')]);
 let worst=0,frame;
 const temp=fs.mkdtempSync(path.resolve(process.argv[3]||'output/b','frame-'));
 try{
  for(const [j,i] of phases.entries()){
   const svg=sampler.sample(i/(sampler.loop===false?143:144)).svg,box=svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
   const height=2*Math.round(360*box[3]/box[2]);
   const still=path.join(temp,'reference.svg');
   fs.writeFileSync(still,svg.replace('<svg ','<svg width="720" height="'+height+'" '));
   const pixels=rgb(['-c:v','librsvg','-i',still]);
   assert.equal(decoded.length,phases.length*pixels.length);
   let delta=0;
   for(let p=0;p<pixels.length;p++)delta+=Math.abs(pixels[p]-decoded[p+j*pixels.length]);
   const error=delta/pixels.length;
   if(error>worst){worst=error;frame=i}
   count++;
  }
 }finally{fs.rmSync(temp,{recursive:true})}
 console.log(key,frame,worst.toFixed(5));
 assert.ok(worst<3,key);
}
assert.equal(count,48);
