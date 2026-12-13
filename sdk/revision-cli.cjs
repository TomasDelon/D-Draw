const fs=require('node:fs'),path=require('node:path');
const {createRevision,reviseRevision,verifyRevision,rebuildRevision,shareRevision,recoverRevision}=require('./revision.cjs');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const {extensions:extension}=require('./formats.cjs');
function writeNew(file,content){
 // An exclusive open prevents overwriting an earlier revision or another process's file.
 const fd=fs.openSync(file,'wx');
 try{fs.writeFileSync(fd,content)}catch(error){try{fs.closeSync(fd)}finally{fs.unlinkSync(file)}throw error}
 try{fs.closeSync(fd)}catch(error){fs.unlinkSync(file);throw error}
}
function deliver(result,output,manifestFile,extra={},brief=false){
 const suffix=extension[result.manifest.artifact.format];
 if(!output.endsWith(suffix))throw Error('Output extension must be '+suffix);
 if(manifestFile&&(!manifestFile.endsWith('.json')||path.resolve(output)===path.resolve(manifestFile)))throw Error('Manifest requires a distinct .json path');
 writeNew(output,result.artifact);
 if(manifestFile){try{writeNew(manifestFile,JSON.stringify(result.manifest,null,2)+'\n')}catch(error){fs.unlinkSync(output);throw error}}
 if(brief)return console.log(output);
 console.log(JSON.stringify({...extra,revisionId:result.manifest.revisionId,parentRevisionId:result.manifest.parentRevisionId,artifact:result.manifest.artifact},null,2));
}
function runComponentCommand(cmd,args){
 const {extractComponent,composeConstruction}=require('./components.cjs');
 const [source,details,target]=args;
 if(cmd==='component-extract' && [2,3].includes(args.length)){
  const out=target??details;
  if(!out.endsWith('.json'))throw Error('Use a .json path for the component');
  writeNew(out,JSON.stringify(extractComponent(read(source),target?read(details):undefined),null,2)+'\n');
 }else if(cmd==='component-compose' && args.length===3 && target.endsWith('.json')){
  // Resolve component paths from the instance list so recipes stay portable.
  const instances=read(details).map(entry=>{
   if(typeof entry.component!=='string')return entry;
   return {...entry,component:read(path.resolve(path.dirname(details),entry.component))};
  });
  writeNew(target,JSON.stringify(composeConstruction(read(source),instances),null,2)+'\n');
 }else throw Error('Invalid component command or arguments. See --help');
}

function runRevisionCommand(cmd,args){
 const lengths={'revision-source':[1,2],'revision-share':[3],'revision-recover':[3],'revision-series':[4], 'revision-create':[3,4],'revision-edit':[4],'revision-rebuild':[2],'revision-verify':[1,2]};
 if(!Object.hasOwn(lengths,cmd)||!lengths[cmd].includes(args.length))throw Error('Invalid revision command or arguments; see --help');
 if(cmd==='revision-source'){
  const [file,original]=args;
  const portable=file.endsWith('.svg');
  if(portable&&original)throw Error('Use just the portable SVG or a manifest and its original SVG');
  const manifest=portable?recoverRevision(fs.readFileSync(file,'utf8')).manifest:read(file);
  verifyRevision(manifest,original?fs.readFileSync(original):undefined);
  if(manifest.source.input?.kind==='composition')throw Error('For hybrid artwork inspect the manifest locally to avoid returning embedded SVG');
  console.log(JSON.stringify(manifest.source.input));
 }else if(cmd==='revision-share'){
  const [file,original,out]=args;
  if(!out.endsWith('.svg'))throw Error('Use a .svg output');
  writeNew(out,shareRevision(read(file),fs.readFileSync(original)));
  console.log(JSON.stringify({shared:true,includesSource:true}));
 }else if(cmd==='revision-recover'){
  const [file,out,manifest]=args;
  deliver(recoverRevision(fs.readFileSync(file,'utf8')),out,manifest);
 }else if(cmd==='revision-create'){
  const [input,output,manifestFile,settings]=args;
  deliver(createRevision(input.endsWith('.json')?read(input):input.endsWith('.dd')?fs.readFileSync(input,'utf8').trim():input,settings?read(settings):{}),output,manifestFile);
 }else if(cmd==='revision-edit'){
  const [previous,patch,output,manifestFile]=args;
  deliver(reviseRevision(read(previous),read(patch)),output,manifestFile);
 }else if(cmd==='revision-series'){
  const [previous,series,output,manifestFile]=args;
  const patches=read(series);
  if(!Array.isArray(patches)||!patches.length||patches.length>128)throw Error('Expected 1 to 128 patch arrays');
  const session=require('./generation.cjs').createBuildSession();
  let manifest=read(previous),result;
  const history=[];
  for(const operations of patches){
   result=reviseRevision(manifest,operations,session);
   manifest=result.manifest;
   history.push(manifest.revisionId);
  }
  deliver(result,output,manifestFile,{history,cache:session.stats()});
 }else if(cmd==='revision-rebuild'){
  const [manifest,output]=args;deliver(rebuildRevision(read(manifest)),output);
 }else{
  const [manifest,artifact]=args;
  console.log(JSON.stringify(verifyRevision(read(manifest),artifact?fs.readFileSync(artifact):undefined),null,2));
 }
}
module.exports={writeNew,deliver,runRevisionCommand,runComponentCommand};
