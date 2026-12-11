// Run with node checks/interactive-media.mjs. Requires FFmpeg (librsvg) and ffprobe.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {animate,png} from '../media.mjs';
import {svg} from '../render.mjs';
import {describeInteractive,recipe} from '../interactive/recipe.mjs';
import {normalizeTimeline,sampleTimeline} from '../interactive/timeline.mjs';

const dir=new URL('../output/timeline-check/',import.meta.url);
await mkdir(dir,{recursive:true});
const motion=normalizeTimeline({
  duration:4,easing:'cosine',tracks:{a:[1.5,-1.5,1.5]}
},describeInteractive('tangent').parameters);
const frame=t=>recipe('tangent',sampleTimeline(motion,t),'light');
const poster=svg(frame(0),{theme:'light'});
const raster=await png(poster,1040);
assert.deepEqual([raster.readUInt32BE(16),raster.readUInt32BE(20)],[1040,600]);
const width=520,height=300,fps=20;
const gif=await animate(frame,{format:'gif',seconds:motion.duration,fps,width,theme:'light'});
const target=fileURLToPath(new URL('tangent.gif',dir));
await Promise.all([
  writeFile(new URL('poster.svg',dir),poster),
  writeFile(new URL('poster.png',dir),raster),
  writeFile(target,gif)
]);

const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries',
  'stream=duration,nb_frames,avg_frame_rate,width,height:frame=best_effort_timestamp_time','-of','json',target]));
const info=probe.streams[0];
assert.deepEqual([info.width,info.height,+info.nb_frames,+info.duration],[width,height,80,4]);
const [num,den]=info.avg_frame_rate.split('/').map(Number);
assert.equal(num/den,fps);
assert.deepEqual(probe.frames.map(f=>+f.best_effort_timestamp_time),Array.from({length:80},(_,i)=>i/fps));

// Decode the actual GIF. A change to frame ordering or timestamps must fail even if the sampler passes.
const stride=width*height*3;
const rgb=execFileSync('ffmpeg',['-nostdin','-loglevel','error','-i',target,'-vf','select=not(mod(n\\,20))',
  '-vsync','0','-pix_fmt','rgb24','-f','rawvideo','-'],{maxBuffer:stride*5});
assert.equal(rgb.length,stride*4);
function count(frame,x,y,matches){
  const px=Math.round(238+66*x),py=Math.round(222-42*y);
  let hits=0;
  for(let j=py-3;j<=py+3;j++)for(let i=px-3;i<=px+3;i++){
    const k=frame*stride+3*(j*width+i);
    if(matches(rgb[k],rgb[k+1],rgb[k+2]))hits++;
  }
  return hits;
}
const dark=(r,g,b)=>Math.max(r,g,b)<100;
const orange=(r,g,b)=>r>g+25&&g>b+15;
for(const [second,slope] of [3,0,-3,0].entries()){
  const a=slope/2;
  assert(count(second,a,a*a,dark)>=18,'Missing contact point at second '+second);
  for(const x of slope?[Math.sign(slope)*.5,Math.sign(slope)]:[-1,1]){
    assert(count(second,x,slope*x-a*a,orange)>=5,'Incorrect tangent at second '+second+' and x = '+x);
  }
  console.log('PASS '+second+' s, decoded contact x = '+a+' and slope = '+slope);
}
console.log('PASS poster SVG, 1040 × 600 PNG, and 80 GIF frames at 20 fps.');
