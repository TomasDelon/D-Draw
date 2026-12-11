// Supply a function of time, e.g. t => SphereStudy({height:.9*Math.cos(2*Math.PI*t)}).
import {mkdtemp,rm,writeFile,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {svg} from './render.mjs';
export {png} from './raster.mjs';
const run=promisify(execFile);
export async function animate(frame,{format='mp4',seconds=5,fps=20,width=1360,theme='dark'}={}) {
  if(!['mp4','gif'].includes(format))throw Error('Select mp4 or gif');
  if(!Number.isInteger(fps)||fps<1||fps>60||!Number.isFinite(seconds)||seconds<=0||seconds>60||
     !Number.isInteger(width)||width<128||width>4096||width%2)throw RangeError('Invalid frame size or timing');
  const n=Math.round(fps*seconds);
  if(n<2||n>600)throw RangeError('Choose between 2 and 600 frames');
  const dir=await mkdtemp(join(tmpdir(),'math-diagrams-'));
  try{
    let ratio;
    for(let i=0;i<n;i++){
      const scene=await frame(i/n,i);
      const xml=typeof scene==='string'?scene:svg(scene,{theme});
      const box=xml.match(/viewBox="([^"]+)"/)?.[1].split(/\s+/).map(Number);
      if(!box||!Number.isFinite(box[3]/box[2])||box[2]<=0||box[3]<=0)throw Error('A valid viewBox is required');
      if(i===0)ratio=box[3]/box[2];
      if(box[3]/box[2]!==ratio)throw Error('Keep the same aspect ratio throughout an animation');
      const h=2*Math.round(width*ratio/2);
      if(h<2||h>4096)throw Error('Invalid image height');
      const source=xml.replace(/^<svg\b([^>]*)>/,(_,attrs)=>'<svg'+attrs.replace(/\s(?:width|height)="[^"]*"/g,'')+' width="'+width+'" height="'+h+'">');
      await writeFile(join(dir,String(i).padStart(4,'0')+'.svg'),source);
    }
    const output=join(dir,'out.'+format);
    const codec=format==='gif'?
      ['-filter_complex','split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4','-loop','0']:
      ['-c:v','libx264','-threads','3','-pix_fmt','yuv420p','-crf','15','-movflags','+faststart'];
    await run('ffmpeg',['-loglevel','error','-nostdin','-framerate',String(fps),'-c:v','librsvg','-i',join(dir,'%04d.svg'),...codec,output],{timeout:240000});
    return await readFile(output);
  }finally{await rm(dir,{recursive:true,force:true})}
}
