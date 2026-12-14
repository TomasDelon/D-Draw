// Optional local FFmpeg adapter shared with the root library. Frames are trusted generated markup.
import {mkdtemp,rm,writeFile,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile);
export async function encodeFrames(frame,{format='mp4',seconds=5,fps=20,width=1360,loop=true,whitePaper=false}={}) {
  if(!['mp4','gif'].includes(format))throw Error('Select mp4 or gif');
  if(!Number.isInteger(fps)||fps<1||fps>60||!Number.isFinite(seconds)||seconds<=0||seconds>60||
     !Number.isInteger(width)||width<128||width>4096||width%2)throw RangeError('Invalid frame size or timing');
  const n=Math.round(fps*seconds);
  if(n<2||n>600)throw RangeError('Choose between 2 and 600 frames');
  const dir=await mkdtemp(join(tmpdir(),'math-diagrams-'));
  try{
    let ratio;
    for(let i=0;i<n;i++){
      const xml=await frame(i/(loop?n:n-1),i);
      const box=xml.match(/viewBox="([^"]+)"/)?.[1].split(/\s+/).map(Number);
      if(!box||!Number.isFinite(box[3]/box[2])||box[2]<=0||box[3]<=0)throw Error('A valid viewBox is required');
      if(i===0)ratio=box[3]/box[2];
      if(box[3]/box[2]!==ratio)throw Error('Keep the same aspect ratio throughout an animation');
      const h=2*Math.round(width*ratio/2);
      if(h<2||h>4096)throw Error('Invalid image height');
      // A file frame has a fixed viewport. librsvg resolves the responsive
      // height against its own default canvas even with explicit attributes.
      const source=xml.replace(/^<svg\b([^>]*)>/,(_,attrs)=>'<svg'+attrs.replace(' style="max-width:100%;height:auto"','').replace(/\s(?:width|height)="[^"]*"/g,'')+' width="'+width+'" height="'+h+'">');
      // GIF has binary transparency. Composite before palette reduction to
      // retain translucent surfaces and antialiased strokes on white paper.
      const paper='<rect x="'+box[0]+'" y="'+box[1]+'" width="'+box[2]+'" height="'+box[3]+'" fill="white"/>';
      const rendered=whitePaper?source.replace(/^<svg\b[^>]*>/,tag=>tag+paper):source;
      await writeFile(join(dir,String(i).padStart(4,'0')+'.svg'),rendered);
    }
    const output=join(dir,'out.'+format);
    const codec=format==='gif'?
      ['-filter_complex','split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4','-loop',loop?'0':'-1']:
      ['-c:v','libx264','-threads','3','-pix_fmt','yuv420p','-crf','15','-movflags','+faststart'];
    await run('ffmpeg',['-loglevel','error','-nostdin','-framerate',String(fps),'-c:v','librsvg','-i',join(dir,'%04d.svg'),...codec,output],{timeout:240000});
    return await readFile(output);
  }finally{await rm(dir,{recursive:true,force:true})}
}
