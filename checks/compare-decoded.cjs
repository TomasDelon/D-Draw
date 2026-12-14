const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const rgba=args=>execFileSync('ffmpeg',['-v','error',...args,'-fps_mode','passthrough','-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:24e6});
module.exports=async function compare(lib,source,folder,extra=[],width=366,{reuse=false}={}){
 const sampler=require(path.join(lib,'motion.cjs')).drawingSampler(source,{theme:'dark'});
 const {encodeFrames}=await import(path.join(lib,'encode.mjs'));
 const {seconds,loop=true}=sampler,fps=24,n=Math.round(seconds*fps);
 fs.mkdirSync(folder,{recursive:true});
 const file=path.join(folder,'movie.gif');
 if(!reuse)fs.writeFileSync(file,await encodeFrames(t=>sampler.sample(t).svg,{format:'gif',seconds,fps,width,loop}));
 const gif=fs.readFileSync(file);
 assert.equal(gif.readUInt16LE(6),width,'Encoded GIF width differs from requested width');
 const probes=[...new Set([0,Math.floor(n/4),Math.floor(n/2),Math.floor(3*n/4),n-1,...extra])].sort((a,b)=>a-b);
 const decoded=rgba(['-i',file,'-vf','select='+probes.map(i=>'eq(n\\,'+i+')').join('+')]);
 let worst=0;
 for(const [j,i] of probes.entries()){
  const svg=sampler.sample(i/(loop?n:n-1)).svg;
  const [,,w,h]=svg.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
  const height=2*Math.round(width*h/w/2);
  assert.equal(gif.readUInt16LE(8),height,'Encoded GIF height differs from the viewBox ratio');
  const still=path.join(folder,'still.svg');
  fs.writeFileSync(still,svg.replace(/^<svg\b[^>]*>/,s=>s.replace(' style="max-width:100%;height:auto"','').replace(/\s(?:width|height)="[^"]*"/g,'')).replace('<svg ','<svg width="'+width+'" height="'+height+'" '));
  const pixels=rgba(['-c:v','librsvg','-i',still]);
  assert.equal(decoded.length,pixels.length*probes.length);
  // librsvg returns premultiplied BGRA, while GIF uses binary transparency.
  // Compare both on paper and dark backgrounds. Invisible RGB is arbitrary.
  for(const background of [16,255]){
   let sum=0;
   for(let k=0;k<pixels.length;k+=4){
    const l=k+j*pixels.length;
    const a=pixels[k+3]/255,b=decoded[l+3]/255;
    for(let c=0;c<3;c++){
     const stillColor=pixels[k+c]+background*(1-a);
     const gifColor=decoded[l+c]*b+background*(1-b);
     sum+=Math.abs(stillColor-gifColor);
    }
   }
   worst=Math.max(worst,sum/(pixels.length/4*3));
  }
 }
 return {seconds,n,worst,probes};
}
