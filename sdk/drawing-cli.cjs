const fs=require('node:fs');
const {expandDrawing}=require('./drawing.cjs');
const {sampleDrawing}=require('./motion.cjs');
const {createRevision,reviseRevision,verifyRevision,recoverRevision}=require('./revision.cjs');
const {deliver,writeNew}=require('./revision-cli.cjs');
const text=file=>fs.readFileSync(file,'utf8');
const read=file=>JSON.parse(text(file));
function input(value){
 if(value!=='-')return value.endsWith('.dd')?text(value).trim():value;
 if(process.stdin.isTTY)throw Error('Pipe D Draw source to standard input or supply a .dd file');
 const source=text(0).trim();
 if(!source)throw Error('Expected D Draw source on standard input');
 return source;
}
function pair(file){
 if(!file.endsWith('.svg'))throw Error('Use an .svg path');
 return file.slice(0,-4)+'.json';
}
function getRevision(svg){
 const file=pair(svg);
 const artifact=text(svg);
 if(artifact.includes('<metadata id="dd-source">'))return recoverRevision(artifact).manifest;
 const manifest=read(file);
 verifyRevision(manifest,artifact);
 if(typeof manifest.source.input!=='string')throw Error('Use revision-source and revision-edit for JSON recipes');
 return manifest;
}
function format(mode){
 if(!['static','interactive','animated'].includes(mode))throw Error('Choose static, interactive or animated');
 return mode+'-svg';
}
function patch(manifest,[action,value,replacement]){
 const source=manifest.source.input;
 let next;
 if(action==='replace'){
  if(!value||source.indexOf(value)<0||source.indexOf(value)!==source.lastIndexOf(value))throw Error('The old text must occur exactly once');
  next=source.replace(value,()=>replacement);
 }else if(action==='append')next=source+'\n'+value;
 else if(action==='mode')return {op:'add',path:'/options/format',value:format(value)};
 else if(action==='theme')return {op:'add',path:'/options/theme',value};
 else throw Error('Use append, replace, mode or theme');
 return {op:'replace',path:'/input',value:next};
}
function runDrawingCommand(cmd,args){
 const [first,second,third,fourth]=args;
 if(cmd==='review'&&args.length>=1&&args.length<=2){
  if(second!==undefined&&second!=='--fit')throw Error('Use review source.dd [--fit]');
  const report=require('./review.cjs').reviewDrawing(input(first),{fit:second==='--fit'});
  if(['invalid','partial'].includes(report.status))process.exitCode=1;
  return console.log(JSON.stringify(report));
 }
 if(cmd==='check'&&args.length>=2){
  const source=first.endsWith('.svg')?getRevision(first).source.input:input(first);
  const rules=second.endsWith('.json')?read(second):JSON.parse(second);
  const options={inputs:Object.create(null)}
  for(let i=2;i<args.length;i++){
   const arg=args[i]
   if(i===2&&/^\d+$/.test(arg)){options.samples=Number(arg);continue}
   if(arg==='--sweep'&&options.sweep===undefined&&args[i+1]){options.sweep=args[++i];continue}
   if(arg==='--time'&&options.time===undefined&&args[i+1]){options.time=Number(args[++i]);continue}
   const match=/^([A-Za-z]\w*)=(\S+)$/.exec(arg)
   if(!match||Object.hasOwn(options.inputs,match[1]))throw TypeError('Use check source.dd rules.json [samples] [--sweep name] [--time seconds] [name=number ...]')
   options.inputs[match[1]]=Number(match[2])
  }
  const result=require('./invariants.cjs').checkDrawing(source,rules,options);
  if(!result.ok)process.exitCode=1;
  return console.log(JSON.stringify(result));
 }
 if(cmd==='diagnose-drawing'&&args.length===1){
  const source=first.endsWith('.dd')?text(first):first;
  return console.log(JSON.stringify(require('./diagnostics.cjs').diagnoseDrawing(source)));
 }
 if(cmd==='inspect'&&args.length>=1&&args.length<=2){
  const source=first.endsWith('.svg')?getRevision(first).source.input:input(first);
  return console.log(JSON.stringify(require('./intent.cjs').inspectDrawing(source,second==='--details'?{details:true}:{target:second})));
 }
 if((cmd==='patch'||cmd==='undo')&&args.length===3){
  const current=getRevision(first);
  const intent=require('./intent.cjs');
  const result=cmd==='patch'?intent.reviseDrawing(current,third.endsWith('.json')?read(third):JSON.parse(third),current.revisionId):
   intent.undoDrawing(current,getRevision(second));
  const output=cmd==='patch'?second:third;
  if(!output.endsWith('.svg'))throw Error('Use an .svg output');
  writeNew(output,require('./revision.cjs').shareRevision(result.manifest,result.artifact));
  return console.log(output);
 }
 if(cmd==='source'&&args.length===1)return console.log(getRevision(first).source.input);
 if(cmd==='studies'&&args.length===2&&first==='--best')
  return console.log(JSON.stringify(require('./studies.cjs').bestStudy(second)));
 if(cmd==='studies'&&args.length===2&&first==='--find')
  return console.log(require('./studies.cjs').findStudies(second).join('\n'));
 if(cmd==='studies'&&args.length<=1){
  const {allKeys:keys,readStudy}=require('./studies.cjs');
  return console.log(args.length?readStudy(first):keys.join('\n'));
 }
 if(cmd==='frame'&&args.length===3&&third.endsWith('.svg')){
  const {svg}=sampleDrawing(input(first),Number(second));
  return writeNew(third,svg);
 }
 if(cmd==='expand'&&args.length===1){
  const source=input(first);
  const expanded=require('./drawing-family.cjs').compactCut(source)?{spec:require('./cut-svg.cjs').sectionSpec(source),seconds:6}:expandDrawing(source);
  return console.log(JSON.stringify(expanded));
 }
 if(cmd==='sample'&&args.length===2)return console.log(JSON.stringify(sampleDrawing(input(first),Number(second)).observations));
 if(cmd==='draw'&&args.length>=2&&args.length<=4){
  const settings=fourth?read(fourth):{};
  const source=input(first);
  const preferred=source.startsWith('gallery(')||/^(graph|data|panels)\(\)/.test(source)?'static':'interactive';
  const result=createRevision(source,{...settings,format:format(third||preferred)});
  return deliver(result,second,pair(second),{},true);
 }
 if(cmd==='edit'&&args.length===(third==='replace'?5:4)){
  const manifest=getRevision(first);
  const result=reviseRevision(manifest,[patch(manifest,args.slice(2))]);
  return deliver(result,second,pair(second),{},true);
 }
 throw Error('Invalid '+cmd+' arguments. See --help');
}
async function exportGif(args,format='gif'){
 const [first,output,width='640',fps='20',paper='white']=args;
 if(args.length<2||args.length>5||!['white','transparent'].includes(paper)||!output.endsWith('.'+format)||format==='mp4'&&paper!=='white')throw Error('Use '+format+' source.dd output.'+format+' [width] [fps]'+(format==='gif'?' [white|transparent]':''));
 if(fs.existsSync(output))throw Error('Output already exists');
 const sampler=require('./motion.cjs').drawingSampler(input(first));
 if(!sampler.moving)throw Error(format.toUpperCase()+' requires motion');
 const {encodeFrames}=await import('./encode.mjs');
 const bytes=await encodeFrames(t=>sampler.sample(t).svg,{format,whitePaper:paper==='white',loop:sampler.loop,seconds:sampler.seconds,width:Number(width),fps:Number(fps)});
 writeNew(output,bytes);
 console.log(output);
}
module.exports={runDrawingCommand,exportGif};
