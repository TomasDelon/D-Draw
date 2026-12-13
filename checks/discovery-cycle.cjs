const path=require('node:path');
const {spawnSync}=require('node:child_process');
const enc=require('js-tiktoken').getEncoding('o200k_base');
const response={};
for(const dir of process.argv.slice(2)){
 const run=(...args)=>{
  const {status,stdout,stderr}=spawnSync(process.execPath,[path.resolve(dir,'generate-cli.cjs'),...args],{encoding:'utf8'});
  const text=(stdout+stderr).trim();
  return {status,tokens:enc.encode(text).length,excerpt:text.slice(0,100)};
 };
 const results={};
 for(const topic of ['sphere','perpendicular','parity','histogram','reflection']){
  results[topic]={search:run('studies','--find',topic),best:run('studies','--best',topic)};
 }
 results.help=run('--help');
 results.error=run('sample','graph();layer(A);A->G','0');
 response[dir]=results;
}
console.log(JSON.stringify(response,null,2));
