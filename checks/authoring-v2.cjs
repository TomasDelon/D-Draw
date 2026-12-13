// Run from the repository root with js-tiktoken available to Node.
// Supply the two frozen SDK paths in order, or use the local trial layout.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const encoder=require('js-tiktoken').getEncoding('o200k_base');
const tokens=s=>encoder.encode(s).length;
const read=p=>fs.readFileSync(p,'utf8').trim();
const {problems,readStudy}=require('../sdk/studies.cjs');
const packages=[process.argv[2]||'output/constraint/extracted/sdk',process.argv[3]||'output/v2/trial/package'];
function median(values){
 const v=values.slice().sort((a,b)=>a-b),i=Math.floor(v.length/2);
 return (v[i]+v[v.length-1-i])/2;
}
function measure(dir,index){
 const sdk=require(path.resolve(dir));
 const rows=problems.map(({key,mode:format},i)=>{
  const group=(index?'def':'abc')[i<17?0:i<34?1:2];
  const base='.scratch/v2/trials/'+group+'/'+key.slice(-2);
  const first=read(base+'.dd'),fix=fs.existsSync(base+'.fix.dd');
  const final=fix?read(base+'.fix.dd'):first;
  let error;
  try{sdk.createRevision(first,{format})}catch(e){error=e.message}
  const result=sdk.createRevision(final,{format});
  sdk.verifyRevision(result.manifest,result.artifact);
  let passes=0;
  const times=[];
  for(let n=0;n<3;n++){
   const start=performance.now();
   const r=sdk.createRevision(final,{format});
   times.push(performance.now()-start);
   if(r.artifact===result.artifact)passes++;
  }
  assert.equal(passes,3);
  return {key,format,group,error,fix,firstTokens:tokens(first),tokens:tokens(final),bytes:Buffer.byteLength(result.artifact),ms:+median(times).toFixed(3)};
 });
 const summary={firstCompiled:rows.filter(r=>!r.error).length,verified:rows.length,revised:rows.filter(r=>r.fix).length};
 for(const k of ['firstTokens','tokens','bytes','ms'])summary[k]=median(rows.map(r=>r[k]));
 summary.spatialTokens=median(rows.slice(34).map(r=>r.tokens));
 summary.totalTokens=rows.reduce((n,r)=>n+r.tokens,0);
 return {summary,rows};
}
function edits(){
 const sdk=require('../sdk');
 return [['01','style(X,secondary)'],['07','label(P,Slider)'],['37','style(diagonal,tertiary)'],['47','style(H,warning)']].map(([n,append])=>{
  const key='case-'+n,source=readStudy(key);
  const initial=sdk.createRevision(source,{format:problems.find(p=>p.key===key).mode});
  const value=source+'\n'+append;
  const next=sdk.reviseRevision(initial.manifest,[{op:'replace',path:'/input',value}]);
  assert.notEqual(next.artifact,initial.artifact);
  assert.deepEqual(sdk.sampleDrawing(value,.25).observations,sdk.sampleDrawing(source,.25).observations);
  assert.equal(sdk.recoverRevision(sdk.shareRevision(next.manifest,next.artifact)).manifest.source.input,value);
  return {key,append,editTokens:tokens(append),fullTokens:tokens(value)};
 });
}
const syntax=['P=on(AB,.3)','P=slide(A,B,.3)','s=segment(A,B);P=on(s,.3)','cut(sphere(3),plane(1,1,1,1))','S=sphere(3);H=plane(1,1,1,1);cut(S,H)'].map(source=>({source,tokens:tokens(source)}));
console.log(JSON.stringify({syntax,edits:edits(),rc2:measure(packages[0],0),trial:measure(packages[1],1)},null,2));
