// Expose one authoring instruction at a time. Never load the grading rubric.
const fs=require('node:fs'),path=require('node:path');
const [arm,model,command,...args]=process.argv.slice(2);
if(!['candidate','reference'].includes(arm)||!['terra','sol'].includes(model))throw Error('Use an assigned arm and model');
const root=path.resolve(__dirname,process.env.DDRAW_TRIAL==='speed'?'../output/speed':'../output/finish'),dir=path.join(root,'trials',arm,model);
fs.mkdirSync(dir,{recursive:true,mode:0o700});
const sdkRoot=path.join(root,arm,'package');
const log=path.join(dir,'traffic.jsonl');
function answer(output){
 const text=typeof output==='string'?output:JSON.stringify(output);
 fs.appendFileSync(log,JSON.stringify({command,args,text})+'\n',{mode:0o600});
 console.log(text);
}
if(command==='help'){
 const helper=path.join(sdkRoot,'topic-help.cjs');
 if(!fs.existsSync(helper))answer('No topic index in this package. Use guide.');
 else try{answer(require(helper).topicHelp(args))}catch(e){answer(e.message)}
 return;
}
if(command==='guide'){
 const file=args[0]||'SKILL.md';
 if(!/^(?:SKILL|GUIDE|references\/[a-z0-9-]+)\.md$/.test(file))throw Error('Use a packaged guide path');
 const p=path.join(sdkRoot,'skills/math-diagrams',file);
 answer(fs.existsSync(p)?fs.readFileSync(p,'utf8'):'No such guide');
 return;
}
const tasks=require(process.env.DDRAW_TRIAL==='speed'?'../output/speed/sealed/prompts.json':'../output/geometry/sealed/prompts.json').filter(t=>
 (Number(t.id.slice(2))<=(t.cohort==='core'?20:10))===(model==='sol'));
function next(){
 for(const {id,mode,brief,edit} of tasks){
  const read=phase=>{
   const f=path.join(dir,id+'-'+phase+'.json');
   return fs.existsSync(f)?JSON.parse(fs.readFileSync(f)):null;
  };
  const initial=read('first');
  if(!initial)return {id,mode,phase:'first',brief};
  const fix=read('fix');
  if(!initial.ok&&!fix)return {id,phase:'fix',error:initial.error};
  if(!read('edit'))return {id,phase:'edit',edit};
 }
 return {finished:true};
}
const task=next();
if(command==='next'||task.finished){answer(task);return}
if(command!==task.id||args[0]!==task.phase||args.length!==2)throw Error('Use next for the current instruction');
const source=args[1].trim(),item=tasks.find(t=>t.id===task.id);
const filename=path.join(dir,task.id+'-'+task.phase);
let result={id:task.id,phase:task.phase,mode:item.mode,source,ok:false};
if(source){
 const sdk=require(sdkRoot);
 try{
  const revision=sdk.createRevision(source,{format:item.mode+'-svg',theme:'dark'});
  const svg=sdk.shareRevision(revision.manifest,revision.artifact);
  fs.writeFileSync(filename+'.svg',svg,{flag:'wx',mode:0o600});
  result.ok=true;result.bytes=Buffer.byteLength(svg);
 }catch(e){result.error=e.message.slice(0,200)}
}else result.error='Omitted';
fs.writeFileSync(filename+'.json',JSON.stringify(result),{flag:'wx',mode:0o600});
answer({ok:result.ok,...result.ok?{}:{error:result.error},next:next()});
