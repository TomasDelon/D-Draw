const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const base=path.resolve(__dirname,'../output/finish');
const sdk=require(path.join(base,'candidate/package'));
const old=path.join(base,'old');
const files=fs.readdirSync(old,{recursive:true}).filter(f=>f.endsWith('.svg'));
assert.equal(files.length,258);
for(const file of files){
 const svg=fs.readFileSync(path.join(old,file),'utf8');
 const rev=sdk.recoverRevision(svg);
 assert.ok(rev.manifest.source.input,file);
 console.log('verified',file);
}
const modes=['interactive','animated','animated','interactive','static','interactive'];
for(const author of ['sol','terra']){
 const dir=path.join(base,'dev',author);
 const stage=name=>JSON.parse(fs.readFileSync(path.join(dir,name+'.json'),'utf8'));
 const first=stage('first'),edited=stage('edit');
 for(const [id,input] of Object.entries(first)){
  const mode=(author==='sol'?['animated','interactive','animated','interactive','animated','animated']:modes)[Number(id.slice(1))-1];
  const format=mode+'-svg';
  const rev=sdk.createRevision(input,{format,theme:'dark'});
  const restored=sdk.recoverRevision(sdk.shareRevision(rev.manifest,rev.artifact));
  const child=sdk.reviseRevision(restored.manifest,[{op:'replace',path:'/input',value:edited[id]}]);
  assert.equal(child.manifest.parentRevisionId,rev.manifest.revisionId);
  assert.notEqual(child.artifact,rev.artifact);
  assert.equal(child.artifact,sdk.createRevision(edited[id],{format,theme:'dark'}).artifact);
  const reopened=sdk.recoverRevision(sdk.shareRevision(child.manifest,child.artifact));
  assert.equal(reopened.manifest.source.input,edited[id]);
  console.log('verified pilot',id,mode);
 }
}
console.log('PASS 258 prior SVGs and 12 source versus embedded edits');
