const path=require('node:path');
const assert=require('node:assert/strict');
const dirs=process.argv.slice(2).map(p=>path.resolve(p));
const packs=dirs.map(p=>require(p));
assert.equal(packs.length,2);
const {readStudy}=require(path.join(dirs[0],'studies.cjs'));
const results=[];
for(const [key,format] of [['case-47','animated-svg'],['case-07','interactive-svg'],['case-37','static-svg']]){
 const samples=packs.map(pkg=>{
  const result=pkg.createRevision(readStudy(key),{format});
  return {svg:pkg.shareRevision(result.manifest,result.artifact),result};
 });
 const timings=[[],[]];
 for(let i=0;i<31;i++){
  for(const idx of i%2?[1,0]:[0,1]){
   const {svg,result}=samples[idx];
   const start=performance.now();
   const recovered=packs[idx].recoverRevision(svg);
   const elapsed=performance.now()-start;
   assert.deepEqual(recovered,result);
   if(i)timings[idx].push(elapsed);
  }
 }
 const [reference,release]=timings.map((values,i)=>{
  values.sort((a,b)=>a-b);
  return {sharedBytes:Buffer.byteLength(samples[i].svg),medianMs:values[14],p95Ms:values[28]};
 });
 results.push({key,format,reference,release});
}
console.log(JSON.stringify(results,null,2));
