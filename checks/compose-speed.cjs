// Alternate warm runs on the same legacy input. Compare a compact study with
// its explicit construction separately, since the older SDK cannot parse it.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const reference=require(path.resolve(process.argv[2])),candidate=require(path.resolve(process.argv[3]||'sdk'));
const read=name=>fs.readFileSync('sdk/examples/verification/'+name+'.dd','utf8').trim();
const compact=read('medians');
const explicit=compact.replace('median(A,B,C).muted','E=mid(B,C).hide;segment(A,E).muted')
 .replace('median(B,C,A).muted','F=mid(C,A).hide;segment(B,F).muted')
 .replace('M=median(C,A,B)','M=mid(A,B).secondary;segment(C,M).secondary');
const cases=[[reference,read('similar')],[candidate,read('similar')],[reference,explicit],[candidate,compact]];
for(const format of ['static-svg','interactive-svg']){
 const jobs=cases.map(([sdk,source])=>()=>sdk.generateDiagram(source,{format,theme:'dark'}).svg);
 assert.equal(jobs[0](),jobs[1]());
 const results=jobs.map((fn,i)=>({source:cases[i][1].length,bytes:Buffer.byteLength(fn()),ms:[]}));
 for(let i=0;i<42;i++)for(let j=0;j<4;j++){
  const k=i%2?3-j:j, t=performance.now();jobs[k]();
  if(i>=6)results[k].ms.push(performance.now()-t);
 }
 console.log(format,'previous/current similar, previous explicit/current compact',results.map(({ms,...r})=>{
  ms.sort((a,b)=>a-b);
  return {...r,median:ms[18].toFixed(3),p95:ms[34].toFixed(3)};
 }));
}
