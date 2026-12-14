const fs=require('node:fs'),path=require('node:path');
const target=path.resolve(process.argv[2]||'sdk');
const {drawingSampler}=require(path.join(target,'motion.cjs'));
const {readStudy}=require(path.join(target,'studies.cjs'));
const {execFileSync}=require('node:child_process');
const assert=require('node:assert/strict');
const keys=['oblique-sphere','ring-section','cycle-local-saddle','cycle-local-wave','cycle-maplab-collapse','cycle-maplab-square',
 'physicslab-pendulum','physicslab-damped-pendulum','physicslab-critical-angle','physicslab-reversed-media','physicslab-odd-harmonics','physicslab-beats'];
(async()=>{
 const {encodeFrames}=await import(path.join(target,'encode.mjs'));
 for(const key of keys){
  const sampler=drawingSampler(readStudy(key),{theme:'dark'});
  const dir=path.resolve(process.argv[3]||'output/b','figures',key);
  fs.mkdirSync(dir,{recursive:true});
  const file=path.join(dir,'motion.gif');
  fs.writeFileSync(file,await encodeFrames(t=>sampler.sample(t).svg,{format:'gif',loop:sampler.loop,seconds:6,width:720,fps:24}));
  const frames=execFileSync('ffmpeg',['-v','error','-i',file,'-f','framemd5','-'],{encoding:'utf8'}).split('\n').filter(l=>l&&l[0]!=='#').map(l=>l.split(',').pop());
  assert.equal(frames.length,144,key);
  const unique=new Set(frames).size;
  assert.ok(unique>10,key+' GIF motion');
  console.log(key,frames.length,unique,fs.statSync(file).size);
 }
})().catch(e=>{console.error(e.message.slice(0,320));process.exitCode=1});
