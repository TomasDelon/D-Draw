const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.resolve('output/100'),sdk=require(path.resolve(process.argv[2]||'sdk')),old=require(dir+'/frozen/package');
let count=0,previous=0;
for(const model of ['terra','luna'])for(const phase of ['first','edit']){
 const inputs=JSON.parse(fs.readFileSync(dir+'/'+model+'/'+phase+'.json','utf8'));
 for(const [id,s] of Object.entries(inputs)){
  const format=['','static-svg','animated-svg','interactive-svg','static-svg','interactive-svg','animated-svg'][id];
  const r=sdk.createRevision(s,{format});
  assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,s);
  count++;
  if(!(phase==='edit'&&id==='6')){
   const prior=old.createRevision(s,{format});
   assert.ok(sdk.rebuildRevision(prior.manifest).artifact===prior.artifact,model+phase+id);
   previous++;
  }
  const obs=sdk.sampleDrawing(s,0).observations;
  if(id==='1')assert.ok(Math.abs(obs.points.G[0]-(phase==='first'?1:-2)/3)<1e-8);
  if(id==='3')assert.equal(obs.radius,phase==='first'?4:3);
  if(id==='4')assert.ok(Math.abs(obs.slope-(phase==='first'?4:-2))<1e-8);
  if(id==='6')assert.equal(obs.magnitudes.length,phase==='first'?5:7);
 }
}
console.log(count,'sources replayed and recovered,',previous,'previous exports exactly reproduced');
