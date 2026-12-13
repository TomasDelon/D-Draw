// Optional development measurement. Resolve js-tiktoken outside the runtime package.
const {execFileSync}=require('node:child_process');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {getEncoding}=require('js-tiktoken');
const {createRevision,shareRevision}=require('../revision.cjs');
const enc=getEncoding('o200k_base');
const count=text=>enc.encode(text).length;
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dd-measure-'));
const cli=(...args)=>execFileSync(process.execPath,[path.resolve(__dirname,'../generate-cli.cjs'),...args],{cwd:dir,encoding:'utf8'});
const source='cut(sphere(2),1)';
const tokensOf=name=>count(fs.readFileSync(path.resolve(__dirname,'../skills/math-diagrams',name),'utf8'));
const report={node:process.version,platform:process.platform,arch:process.arch,tokenizer:'o200k_base',
 tokens:{source:count(source),suffix:count('.radius'),edited:count(source+'.radius'),patch:count(JSON.stringify([{op:'replace',path:'/input',value:source+'.radius'}])),skill:tokensOf('SKILL.md'),guide:tokensOf('references/sections.md'),brief:count(cli('capabilities','--brief'))},modes:{}};
try{
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const options={format};
  fs.writeFileSync(path.join(dir,'mode.json'),JSON.stringify(options));
  const cold=[];
  for(let i=0;i<5;i++){
   const start=performance.now();
   cli('revision-create',source,i+'.svg',i+'.json','mode.json');
   cold.push(performance.now()-start);
  }
  const compact=cli('revision-source','0.json','0.svg');
  if(JSON.parse(compact)!==source)throw Error('Incorrect source');
  const first=createRevision(source,options);
  const portable=shareRevision(first.manifest,first.artifact);
  const warm=[];
  for(let i=0;i<200;i++){
   const start=performance.now();
   createRevision(source,options);
   warm.push(performance.now()-start);
  }
  report.modes[format]={bytes:first.manifest.artifact.bytes,portableBytes:Buffer.byteLength(portable),tokens:{svg:count(first.artifact),sourceResponse:count(compact)},medianColdCliMs:+cold.sort((a,b)=>a-b)[2].toFixed(3),medianWarmApiMs:+warm.sort((a,b)=>a-b)[100].toFixed(3)};
  for(let i=0;i<5;i++)for(const ext of ['svg','json'])fs.unlinkSync(path.join(dir,i+'.'+ext));
 }
 console.log(JSON.stringify(report,null,2));
}finally{fs.rmSync(dir,{recursive:true})}
