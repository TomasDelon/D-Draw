// Run only after an author finishes. A compiled source can still fail any
// mathematics, interaction or appearance check. Never expose the prompts.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const [arm,model]=process.argv.slice(2);
assert.ok(['candidate','reference'].includes(arm)&&['sol','terra'].includes(model));
const dir=path.resolve('output/speed/trials',arm,model);
const summary={arm,model};
for(const [cohort,size] of [['GC',20],['GT',10]]){
 const row=summary[cohort]={total:size,first:0,corrected:0,edited:0};
 for(let i=1;i<=size;i++){
  const id=cohort+String(i+(model==='terra'?size:0)).padStart(2,'0');
  function read(phase){
   const record=JSON.parse(fs.readFileSync(path.join(dir,id+'-'+phase+'.json')));
   assert.equal(record.id,id);assert.equal(record.phase,phase);
   return record;
  }
  const first=read('first'),last=first.ok?first:read('fix'),edit=read('edit');
  if(first.ok)row.first++;
  if(last.ok)row.corrected++;
  if(last.ok&&edit.ok&&last.source!==edit.source)row.edited++;
 }
}
console.log(JSON.stringify(summary,null,2));
