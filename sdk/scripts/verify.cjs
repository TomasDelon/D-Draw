// Bind evidence to the SDK used for this run, also in an unpacked source ZIP.
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const out=path.join(root,'output');
const receipt=path.join(out,'verified.json');
const hash=data=>createHash('sha256').update(data).digest('hex');
const read=name=>fs.readFileSync(path.join(root,name));
function sourceFiles(){
 // The archived rendering is a test input even though it resides beside reports.
 const files=['evidence/alpha13.html'];
 function walk(dir){
  for(const entry of fs.readdirSync(path.join(root,dir),{withFileTypes:true})){
   const file=path.posix.join(dir,entry.name);
   if(entry.isDirectory()){
    if(entry.name!=='__pycache__'&&(dir || ['benchmarks','source','examples','skills','scripts'].includes(entry.name)))walk(file);
   }else if(entry.isFile() && /\.(?:[cm]?js|py|svg|css|html|dd|json|md|txt)$/.test(file))files.push(file);
  }
 }
 walk('');
 return files.sort();
}
function sourceDigest(){
 return hash(JSON.stringify([...sourceFiles(),'../scripts/modules.cjs'].map(f=>[f,hash(read(f))])));
}
function outputs(){
 const files=['hybrid/browser','components/browser','engine/engine','engine/browser','gallery/results','gallery/examples/index','portable/browser-integration',
  'portable/browser-matrix-light','portable/browser-matrix-dark','inline/browser-report','alpha17/browser-report',
  'dual/browser-report','browser-single','browser-matrix','browser-gestures','varignon/report'];
 for(const engine of ['chromium','firefox','webkit']){
  for(const suite of ['engines','theme','trials','qualification'])files.push(suite+'/'+engine);
 }
 return ['studio/index.html',...files.map(f=>f+'.json'),'gallery/Math-Diagrams.html'];
}
const hashes=()=>Object.fromEntries(outputs().map(f=>[f,hash(read('output/'+f))]));
function check(){
 const data=JSON.parse(fs.readFileSync(receipt));
 assert.equal(data.passed,true,'Run npm run test:all to completion');
 assert.equal(data.sourceSha256,sourceDigest(),'SDK changed since validation');
 assert.deepEqual(data.results,hashes(),'Output changed since validation');
 return data;
}
module.exports={sourceFiles,sourceDigest,check};
if(require.main===module){
 fs.mkdirSync(out,{recursive:true});
 const data={passed:false,sourceSha256:sourceDigest(),node:process.version,playwright:require('playwright/package.json').version};
 fs.writeFileSync(receipt,JSON.stringify(data));
 const started=Date.now();
 const proc=spawnSync(process.execPath,[process.env.npm_execpath,'run','test:suites'],{cwd:root,stdio:'inherit'});
 if(proc.error)throw proc.error;
 if(proc.status!==0)process.exit(proc.status??1);
 assert.equal(sourceDigest(),data.sourceSha256,'SDK changed during testing');
 for(const f of outputs())assert(fs.statSync(path.join(out,f)).mtimeMs>=started-1000,'Stale result '+f);
 data.results=hashes();
 data.passed=true;
 fs.writeFileSync(receipt,JSON.stringify(data,null,2)+'\n');
 console.log('Verified SDK SHA-256',data.sourceSha256);
}
