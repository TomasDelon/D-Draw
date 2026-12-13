// Optional on-device benchmark. Use installed local models only. JSON in, no authored scripts.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const sdk=path.resolve(__dirname,'../sdk');
const {generateDiagram}=require(sdk);
const out=path.join(sdk,'output','local-authors');
fs.mkdirSync(out,{recursive:true});
const briefs=[
 ['section','sphere-section','Change the sphere to radius 2, height range [-2,2], start at 1.2. Snap at -2, 0 and 2. Keep all three readouts and the same camera. Omit presets. Give it id new-section.'],
 ['projection','projection','Project the vector (3,1) onto a line starting at angle 0 radians. Keep both vector component domains, the full angle range, viewport and readouts. Give it id new-projection.'],
 ['tangent','cubic-tangent','Use the polynomial f(x)=1-x²/2 instead. Coefficients are in ascending order. Use viewport x=[-3,3], y=[-2,2], point P moving on [-2,2] initially at x=1. Show only its tangent and one slope readout. Give it id new-tangent.']
];
const models=['qwen2.5:3b','qwen2.5:1.5b'];
const base='http://127.0.0.1:11434/api/';
const save=(name,v)=>fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(v,null,2)+'\n');
function check(key,s){
 assert.equal(s.id,'new-'+key);
 if(key==='section'){
  assert.equal(s.radius,2);assert.equal(s.height.initial,1.2);
  assert.deepEqual(s.height.range,[-2,2]);assert.deepEqual(s.height.snap,[-2,0,2]);
  assert.deepEqual(s.readouts,['height','radius','area']);assert(!s.presets?.length);
  assert.deepEqual(s.camera,{azimuth:-.8,elevation:.35});
 }else if(key==='projection'){
  assert.deepEqual(s.vector.initial,[3,1]);assert.equal(s.direction.initial,0);
  const ref=require(path.join(sdk,'examples/projection.json'));
  for(const f of ['viewport','readouts'])assert.deepEqual(s[f],ref[f]);
  for(const f of ['x','y'])assert.deepEqual(s.vector[f],ref.vector[f]);
  assert.deepEqual(s.direction.range,ref.direction.range);
 }else{
  assert.deepEqual(s.curve.coefficients,[1,0,-.5]);
  assert.deepEqual(s.viewport,{x:[-3,3],y:[-2,2]});
  assert.equal(s.points.length,1);assert.equal(s.points[0].id,'P');assert(!s.points[0].fixed);
  assert.deepEqual(s.points[0].x,{min:-2,max:2,initial:1});
  assert.equal(s.constructions.length,1);assert.equal(s.constructions[0].type,'tangent');
  assert.equal(s.readouts.length,1);assert.equal(s.readouts[0].kind,'slope');
 }
}
(async()=>{
 const installed=(await (await fetch(base+'tags')).json()).models;
 const existing=path.join(out,'results.json');
 const results=process.argv.includes('--resume')&&fs.existsSync(existing)?JSON.parse(fs.readFileSync(existing,'utf8')):[];
 for(const model of models){
  const item=installed.find(m=>m.name===model);
  assert(item&&item.size>100000000&&!item.remote_host,'Local weights required');
  for(const [key,file,brief] of briefs){
   if(results.some(r=>r.model===model && r.key===key && r.digest===item.digest && r.brief===brief))continue;
   const ref=fs.readFileSync(path.join(sdk,'examples',file+'.json'),'utf8');
   const prompt='Return one Math Diagrams JSON specification only. Adapt this valid reference. Keep the exact field names, change the title and labels to match, and do not include code or extra fields.\n'+ref+'\nTask: '+brief;
   const name=model.replace(':','-')+'-'+key;
   const result={model,digest:item.digest,key,brief,compiled:false,meetsBrief:false};
   const start=performance.now();
   try{
    const response=await fetch(base+'generate',{method:'POST',headers:{'content-type':'application/json'},signal:AbortSignal.timeout(180000),
     body:JSON.stringify({model,prompt,format:'json',think:false,stream:false,keep_alive:'1m',options:{temperature:0,seed:42,num_ctx:3072,num_predict:620,num_thread:3}})});
    const answer=await response.json();
    if(!response.ok)throw Error(answer.error||response.statusText);
    result.ms=Math.round(performance.now()-start);
    result.inputTokens=answer.prompt_eval_count;result.outputTokens=answer.eval_count;
    save(name,{prompt,raw:answer.response});
    const spec=JSON.parse(answer.response);
    const artifact=generateDiagram(spec,{mode:'compiled'});
    assert.equal(artifact.status,'ready');result.compiled=true;
    check(key,spec);result.meetsBrief=true;
    fs.writeFileSync(path.join(out,name+'.svg'),artifact.svg);
   }catch(err){result.error=err.message.slice(0,260)}
   results.push(result);save('results',results);
   console.log(name,result.compiled,result.meetsBrief,result.ms,result.error||'');
  }
 }
})().catch(e=>{console.error(e);process.exitCode=1});
