// Post-review regression replay. Keep the independent first-pass score unchanged.
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(process.argv[2]||'sdk');
const sdk=require(root);
const {problems}=require(path.join(root,'studies.cjs'));
let verified=0;
for(const row of require('../.scratch/v2/results.json').trial.rows){
 const base='.scratch/v2/trials/'+row.group+'/'+row.key.slice(-2);
 const format=problems.find(p=>p.key===row.key).mode;
 for(const suffix of row.fix?['.dd','.fix.dd']:['.dd']){
  const source=fs.readFileSync(base+suffix,'utf8').trim();
  const r=sdk.createRevision(source,{format});
  sdk.verifyRevision(r.manifest,r.artifact);
  assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source);
  verified++;
 }
}
console.log('PASS',verified,'original trial inputs and corrections on the reviewed build');
