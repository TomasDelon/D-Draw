// Regenerate editable offline documents, verifying every revision before writing it.
const {createRevision,shareRevision,recoverRevision}=require('../sdk/index.cjs');
const {originals}=require('../sdk/studies.cjs');
const fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(__dirname,'../output/collection/figures');
fs.mkdirSync(dir,{recursive:true});
const entries=[];
for(const item of originals){
 const {key,source,motion}=item;
 const sizes={};
 const name=key.slice(8);
 const sub=path.join(dir,name);
 fs.mkdirSync(sub,{recursive:true});
 fs.writeFileSync(path.join(sub,name+'.dd'),source+'\n');
 for(const mode of ['static','interactive',...(motion?['animated']:[])]){
  const revision=createRevision(source,{theme:'dark',format:mode+'-svg'});
  const svg=shareRevision(revision.manifest,revision.artifact);
  if(recoverRevision(svg).manifest.source.input!==source||/\b(?:NaN|Infinity)\b/.test(revision.artifact.split('<script')[0]))throw Error(key);
  if(mode==='animated'&&(!svg.includes('<animate')||svg.includes('<script')))throw Error(key+' motion');
  fs.writeFileSync(path.join(sub,mode+'.svg'),svg);
  sizes[mode]=Buffer.byteLength(svg);
 }
 entries.push({...item,sizes});
 console.log(name,JSON.stringify(sizes));
}
fs.writeFileSync(path.join(dir,'index.json'),JSON.stringify(entries,null,2));
