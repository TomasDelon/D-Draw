const fs=require('node:fs'),path=require('node:path');
const {createRevision,shareRevision,recoverRevision}=require('../sdk/index.cjs');
const items=require('../sdk/examples/studies/cycle-equations.json');
const dir=path.resolve(__dirname,'../output/equations');
fs.mkdirSync(dir,{recursive:true});
for(const {key} of [...items,{key:'plane'}]){
 const source=key==='plane'?'cut(sphere(1),z=.38)':fs.readFileSync(path.resolve(__dirname,'../sdk/examples/studies/'+key+'.dd'),'utf8').trim();
 const dest=path.join(dir,key);
 fs.mkdirSync(dest,{recursive:true});
 fs.writeFileSync(path.join(dest,key+'.dd'),source+'\n');
 for(const mode of ['static','interactive','animated']){
  const revision=createRevision(source,{theme:'dark',format:mode+'-svg'});
  const svg=shareRevision(revision.manifest,revision.artifact);
  if(recoverRevision(svg).manifest.source.input!==source)throw Error(key);
  fs.writeFileSync(path.join(dest,mode+'.svg'),svg);
 }
 console.log(key,source);
}
