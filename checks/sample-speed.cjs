const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sdk=require(path.resolve(process.argv[2]||'sdk'));
for(const name of ['star','medians']){
 const src=fs.readFileSync('sdk/examples/verification/'+name+'.dd','utf8').trim();
 const times=[[],[]];
 for(let run=0;run<4;run++){
  const outputs=[];
  for(const mode of run%2?[1,0]:[0,1]){
   const start=performance.now();
   const frame=mode?sdk.compileSampler(src):t=>sdk.sampleDrawing(src,t);
   outputs[mode]=Array.from({length:145},(_,i)=>frame(i/144));
   if(run)times[mode].push(Math.round(performance.now()-start));
  }
  assert.deepEqual(outputs[0],outputs[1]);
 }
 console.log(name,'145 frames in ms, single calls / compiled once',times);
}
