// Optional development benchmark. Resolve js-tiktoken outside the SDK.
const {getEncoding}=require('js-tiktoken');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {expandDrawing,createRevision,recoverRevision,shareRevision,sampleDrawing}=require('../index.cjs');
const {readStudy,keys}=require('../studies.cjs');
const enc=getEncoding('o200k_base');
const count=text=>enc.encode(text).length;
const records=[];
const formats=['static-svg','interactive-svg','animated-svg'];
const times=Object.fromEntries(formats.map(k=>[k,[]]));
for(const key of keys){
 const input=readStudy(key);
 const section=input.startsWith('cut(');
 const row={key,tokens:count(input),bytes:Buffer.byteLength(input),sizes:{}};
 if(!section){
  const drawing=expandDrawing(input);
  // Exclude the hundreds of generated trace samples. Report those cases separately.
  if(!drawing.spec.traces)row.expandedTokens=count(JSON.stringify(drawing));
 }
 for(const format of formats){
  const options={format,theme:'light'};
  if(!section&&format==='interactive-svg')options.compress=false;
  const revision=createRevision(input,options);
  const bytes=Buffer.byteLength(revision.artifact);
  const file=shareRevision(revision.manifest,revision.artifact);
  assert.deepEqual(recoverRevision(file),revision);
  for(let i=0;i<3;i++){
   const start=performance.now();
   createRevision(input,options);
   times[format].push(performance.now()-start);
  }
  row.sizes[format]={bytes,editableBytes:Buffer.byteLength(file)};
 }
 records.push(row);
}
const compared=records.filter(r=>r.expandedTokens);
const sum=f=>compared.reduce((s,r)=>s+r[f],0);
const sorted=records.map(r=>r.tokens).sort((a,b)=>a-b);
const skill=count(fs.readFileSync(path.join(__dirname,'../skills/math-diagrams/SKILL.md'),'utf8'));
const total={studies:keys.length,skillTokens:skill,min:sorted[0],max:sorted.at(-1),median:(sorted[Math.floor((sorted.length-1)/2)]+sorted[Math.floor(sorted.length/2)])/2,
 compared:compared.length,source:sum('tokens'),expanded:sum('expandedTokens')};
const timing={};
for(const [key,values] of Object.entries(times)){
 values.sort((a,b)=>a-b);
 const percentile=t=>+values[Math.ceil(t*values.length)-1].toFixed(2);
 timing[key]={runs:values.length,medianMs:percentile(.5),p95Ms:percentile(.95)};
}
const height=t=>sampleDrawing('cut(sphere(2),1)',t).observations;
let maxError=0;
for(let i=0;i<=100;i++){
 const {height:h,radius:r}=height(i/100);
 maxError=Math.max(maxError,Math.abs(h*h+r*r-4));
}
assert.ok(maxError<1e-12);
const report={node:process.version,platform:process.platform,arch:process.arch,tokenizer:'o200k_base',total,timing,maxError,records};
console.log(JSON.stringify(report,null,2));
