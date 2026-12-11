// Reproducible local measurements, not a blind authoring or browser paint benchmark.
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import {compileRecipe} from '../interactive/custom.mjs';
const names=['custom-sine','custom-dfa','custom-rc','custom-incline',
  'custom-triangle-area','custom-affine-projection','custom-signed-integral'];
const report={node:process.version,samples:3,fixtures:{}};
for(const name of names){
  const file=new URL('../examples/'+name+'.mjs',import.meta.url),src=readFileSync(file,'utf8');
  const times=[],exports=[];let r,compact;
  for(let i=0;i<report.samples;i++){
    let t=performance.now();r=await compileRecipe(file);times.push(performance.now()-t);
    t=performance.now();compact=r.svg();exports.push(performance.now()-t);
  }
  report.fixtures[name]={sourceBytes:Buffer.byteLength(src),sourceLines:src.trimEnd().split('\n').length,
    compileMs:times,compactExportMs:exports,compactBytes:Buffer.byteLength(compact),
    inlineBytes:Buffer.byteLength(r.svg({},{runtime:'inline'})),
    sharedDocumentBytes:Buffer.byteLength(r.svg({},{runtime:'./runtime.js'})),
    sharedRuntimeBytes:Buffer.byteLength(r.sharedRuntime())};
}
const dir=new URL('../output/custom-profile/',import.meta.url);mkdirSync(dir,{recursive:true});
writeFileSync(new URL('report.json',dir),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
