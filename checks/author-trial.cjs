// Reproducible CLI driver for a file of human- or model-authored sources.
// It cannot generate a drawing description, access a model, or retry a task.
const fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const [sdk,prompts,submissions,destination]=process.argv.slice(2);
const cli=path.resolve(sdk,'generate-cli.cjs');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const tasks=new Map(read(prompts).map(t=>[t.id,t]));
const dir=path.resolve(destination);
fs.mkdirSync(dir,{recursive:true});
function invoke(...args){
 const start=performance.now();
 const {stderr,stdout,status}=spawnSync(process.execPath,[cli,...args],{cwd:dir,encoding:'utf8',env:{...process.env,NODE_PATH:''}});
 return {ms:Math.round(performance.now()-start),ok:status===0,output:(status?stderr:stdout).trim().slice(0,2000)};
}
for(const [id,source] of Object.entries(read(submissions))){
 const t=tasks.get(id);
 if(!t||!/^[DR]\d\d$/.test(id)||typeof source!=='string')throw Error('Use an object mapping task IDs to source strings');
 fs.writeFileSync(path.join(dir,id+'.dd'),source,{flag:'wx'});
 const draw=invoke('draw',id+'.dd',id+'.svg',t.mode);
 const sample=draw.ok?invoke('sample',id+'.dd','0'):null;
 const result={id,mode:t.mode,draw,sample};
 fs.writeFileSync(path.join(dir,id+'.result.json'),JSON.stringify(result,null,2)+'\n',{flag:'wx'});
 console.log(id,draw.ok?'OK':draw.output.slice(0,180));
}
