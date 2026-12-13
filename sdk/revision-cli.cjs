const fs=require('node:fs'),path=require('node:path');
const {createRevision,reviseRevision,verifyRevision,rebuildRevision}=require('./revision.cjs');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const extension={'interactive-svg':'.svg','static-svg':'.svg','inline-svg':'.mjs',html:'.html'};
function writeNew(file,content){
 // An exclusive open prevents overwriting an earlier revision or another process's file.
 const fd=fs.openSync(file,'wx');
 try{fs.writeFileSync(fd,content)}catch(error){try{fs.closeSync(fd)}finally{fs.unlinkSync(file)}throw error}
 try{fs.closeSync(fd)}catch(error){fs.unlinkSync(file);throw error}
}
function deliver(result,output,manifestFile){
 const suffix=extension[result.manifest.artifact.format];
 if(!output.endsWith(suffix))throw Error('Output extension must be '+suffix);
 if(manifestFile&&(!manifestFile.endsWith('.json')||path.resolve(output)===path.resolve(manifestFile)))throw Error('Manifest requires a distinct .json path');
 writeNew(output,result.artifact);
 if(manifestFile){try{writeNew(manifestFile,JSON.stringify(result.manifest,null,2)+'\n')}catch(error){fs.unlinkSync(output);throw error}}
 console.log(JSON.stringify({revisionId:result.manifest.revisionId,parentRevisionId:result.manifest.parentRevisionId,artifact:result.manifest.artifact},null,2));
}
function runRevisionCommand(cmd,args){
 const lengths={'revision-create':[3,4],'revision-edit':[4],'revision-rebuild':[2],'revision-verify':[1,2]};
 if(!Object.hasOwn(lengths,cmd)||!lengths[cmd].includes(args.length))throw Error('Invalid revision command or arguments; see --help');
 if(cmd==='revision-create'){
  const [input,output,manifestFile,settings]=args;
  deliver(createRevision(input.endsWith('.json')?read(input):input,settings?read(settings):{}),output,manifestFile);
 }else if(cmd==='revision-edit'){
  const [previous,patch,output,manifestFile]=args;
  deliver(reviseRevision(read(previous),read(patch)),output,manifestFile);
 }else if(cmd==='revision-rebuild'){
  const [manifest,output]=args;deliver(rebuildRevision(read(manifest)),output);
 }else{
  const [manifest,artifact]=args;
  console.log(JSON.stringify(verifyRevision(read(manifest),artifact?fs.readFileSync(artifact):undefined),null,2));
 }
}
module.exports={runRevisionCommand};
