const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const rgb=args=>execFileSync('ffmpeg',['-v','error',...args,'-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:24e6});
module.exports=async function compare(lib,source,folder,extra=[],width=366){
 const sampler=require(path.join(lib,'motion.cjs')).drawingSampler(source,{theme:'dark'});
 const {encodeFrames}=await import(path.join(lib,'encode.mjs'));
 const {seconds,loop=true}=sampler,fps=24,n=Math.round(seconds*fps);
 fs.mkdirSync(folder,{recursive:true});
 const file=path.join(folder,'movie.gif');
 fs.writeFileSync(file,await encodeFrames(t=>sampler.sample(t).svg,{format:'gif',seconds,fps,width,loop}));
 const probes=[...new Set([0,Math.floor(n/4),Math.floor(n/2),Math.floor(3*n/4),n-1,...extra])].sort((a,b)=>a-b);
 const decoded=rgb(['-i',file,'-vf','select='+probes.map(i=>'eq(n\\,'+i+')').join('+')]);
 let worst=0;
 for(const [j,i] of probes.entries()){
  const svg=sampler.sample(i/(loop?n:n-1)).svg;
  const [,,w,h]=svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  const still=path.join(folder,'still.svg');
  fs.writeFileSync(still,svg.replace(/^<svg\b[^>]*>/,s=>s.replace(/\s(?:width|height)="[^"]*"/g,'')).replace('<svg ','<svg width="'+width+'" height="'+2*Math.round(width*h/w/2)+'" '));
  const pixels=rgb(['-c:v','librsvg','-i',still]);
  assert.equal(decoded.length,pixels.length*probes.length);
  let sum=0;
  for(let k=0;k<pixels.length;k++)sum+=Math.abs(pixels[k]-decoded[k+j*pixels.length]);
  worst=Math.max(worst,sum/pixels.length);
 }
 return {seconds,n,worst,probes};
}
