// Build a standalone offline gallery from actual revision artifacts.
const fs=require('node:fs');
const path=require('node:path');
const {createRevision,reviseRevision,shareRevision,verifyRevision,rebuildRevision}=require('../revision.cjs');
const dir=path.resolve(__dirname,'../output/section-gallery');
fs.mkdirSync(dir,{recursive:true});
const save=(name,data)=>fs.writeFileSync(path.join(dir,name),data);
const samples={};
for(const solid of ['sphere','cylinder']){
 for(const mode of ['static','interactive','animated']){
  const input='cut('+solid+'(2),1)';
  const first=createRevision(input,{format:mode+'-svg'});
  const second=reviseRevision(first.manifest,[{op:'replace',path:'/input',value:input+'.radius'}]);
  for(const [suffix,revision] of [['',first],['-radius',second]]){
   const key=solid+'-'+mode+suffix;
   const {manifest,artifact}=revision;
   const portable=shareRevision(manifest,artifact);
   save(key+'.svg',artifact);
   save(key+'.json',JSON.stringify(manifest,null,2));
   save(key+'-portable.svg',portable);
   samples[key]={input:manifest.source.input,bytes:Buffer.byteLength(portable),data:Buffer.from(portable).toString('base64')};
  }
 }
}
for(const [example,key,value] of [['vector','vector',[2,-3]],['parabola','at',-1]]){
 const spec=require('../examples/'+example+'-short.json');
 const before=createRevision(spec,{format:'static-svg'});
 const after=reviseRevision(before.manifest,[{op:'replace',path:'/input/'+key,value}]);
 for(const [suffix,{manifest,artifact}] of [['before',before],['after',after]]){
  verifyRevision(manifest,artifact);
  if(rebuildRevision(manifest).artifact!==artifact)throw Error('Revision mismatch');
  const name=example+'-'+suffix;
  save(name+'.svg',artifact);
  save(name+'.json',JSON.stringify(manifest,null,2));
  samples[name]={data:Buffer.from(artifact).toString('base64'),input:JSON.stringify(manifest.source.input)};
 }
}
const template=fs.readFileSync(path.join(__dirname,'section-gallery.html'),'utf8');
save('index.html',template.replace('/*ARTIFACTS*/',()=>JSON.stringify(samples)));
console.log(path.join(dir,'index.html'));
