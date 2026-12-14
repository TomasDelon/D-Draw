// Run with node --expose-gc checks/export100-sampling.cjs.
const assert=require('node:assert/strict');
const {compileSampler,sampleDrawing}=require(require('node:path').resolve(process.argv[2]||'sdk'));
const cases=[
 ['planar','O=(0,0);A=on(O,2,0);B=rotate(A,90);polygon(O,A,B);spin(A);time(4)'],
 ['spatial','cut(sphere(5),plane(2,1,2,9)).linked.radius.orbit(360,0,4).loop'],
 ['lab','proof(pythagorean).details()']
];
const phases=[0,.75,.25,1,.5,.25,0];
for(const [name,source] of cases){
 for(const theme of ['light','dark']){
  const sample=compileSampler(source,{theme});
  for(const phase of phases){
   const actual=sample(phase), expected=sampleDrawing(source,phase,{theme});
   assert.deepEqual(actual,expected,`${name} ${theme} ${phase}`);
  }
  console.log('PASS parity',name,theme);
 }
}
const jobs=cases.flatMap(([,source])=>[.8,1.3].map(strokeScale=>{
 const options={theme:strokeScale<1?'light':'dark',profile:{geometry:{strokeScale}}};
 return {source,options,sample:compileSampler(source,options)};
}));
for(const t of phases)for(const job of jobs.reverse()){
 assert.deepEqual(job.sample(t),sampleDrawing(job.source,t,job.options));
}
console.log('PASS interleaved profiles and scenes');
if(global.gc){
 const sizes=[];
 for(let batch=0;batch<12;batch++){
  for(const [,source] of cases){const sample=compileSampler(source);for(let i=0;i<200;i++)sample((i%101)/100)}
  global.gc();sizes.push(process.memoryUsage().heapUsed);
 }
 assert.ok(Math.max(...sizes.slice(-5))-Math.min(...sizes.slice(-5))<2**20,'Retained heap varies by more than 1 MiB');
 console.log('heap bytes after GC:',sizes.join(' '));
}
