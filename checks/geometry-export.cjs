// Rebuild the milestone drawings with a local SDK or an isolated unpacked SDK.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const sdk=path.resolve(process.argv[2]||path.join(__dirname,'../sdk'));
const {createRevision,recoverRevision,shareRevision}=require(sdk);
const {readStudy}=require(path.join(sdk,'studies.cjs'));
const items=require(path.join(sdk,'examples/studies/cycle-constructions.json'));
const out=path.resolve(__dirname,'../output/geometry/figures');
for(const {key} of [...items,{key:'projection-triangle'}]){
 const source=key==='projection-triangle'?'S=sphere(5);H=plane(2,1,2,9);cut(S,H).linked.radius':readStudy(key);
 const dir=path.join(out,key);
 fs.mkdirSync(dir,{recursive:true});
 fs.writeFileSync(path.join(dir,key+'.dd'),source+'\n');
 const sizes=[];
 for(const format of ['static','interactive','animated']){
  const revision=createRevision(source,{theme:'dark',format:format+'-svg'});
  const svg=shareRevision(revision.manifest,revision.artifact);
  assert.equal(recoverRevision(svg).manifest.source.input,source);
  if(format!=='interactive')assert.doesNotMatch(svg,/<script/);
  if(format==='animated')assert.match(svg,/<animate/);
  fs.writeFileSync(path.join(dir,format+'.svg'),svg);
  sizes.push(Buffer.byteLength(svg));
 }
 console.log(key,...sizes);
}
