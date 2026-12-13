// Measure a second author's workflow on the delivered SDK, including fresh
// Node process startup, CLI validation and disk I/O. Use external js-tiktoken.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const enc=require('js-tiktoken').getEncoding('o200k_base');
const count=text=>enc.encode(text).length;
const root=path.resolve(process.argv[2]);
const cli=path.join(root,'sdk/generate-cli.cjs');
const run=(cwd,...args)=>execFileSync(process.execPath,[cli,...args],{cwd,encoding:'utf8',env:{...process.env,NODE_PATH:''}});
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'studio-handoff-'));
const stats=[];
try{
 for(const key of ['altitude','limit','sphere']){
  const input=run(dir,'studies',key).trim();
  const extra={altitude:['append','M=mid(A,B).below.tertiary;labels(M)'],limit:['replace','sin','cos'],sphere:['replace','sphere','cone']}[key];
  for(const mode of ['static','interactive','animated']){
   const cold=[];
   let report;
   for(let i=0;i<5;i++){
    const cwd=path.join(dir,key+'-'+mode+'-'+i);
    fs.mkdirSync(cwd);
    const start=performance.now();
    const response=run(cwd,'draw',input,'a.svg',mode);
    cold.push(+(performance.now()-start).toFixed(2));
    if(i>0)continue;
    const original=fs.readFileSync(path.join(cwd,'a.svg'),'utf8');
    const share=run(cwd,'revision-share','a.json','a.svg','editable.svg');
    const source=run(cwd,'source','editable.svg');
    assert.equal(source.trim(),input);
    const edited=run(cwd,'edit','editable.svg','b.svg',...extra);
    const after=run(cwd,'source','b.svg').trim();
    assert.equal(after,extra[0]==='append'?input+'\n'+extra[1]:input.replace(extra[1],extra[2]));
    assert.equal(fs.readFileSync(path.join(cwd,'a.svg'),'utf8'),original);
    const proof=JSON.parse(run(cwd,'revision-verify','b.json','b.svg'));
    assert.ok(proof.artifactVerified&&proof.manifestVerified);
    report={key,mode,inputTokens:count(input),svgTokens:count(original),sourceResponseTokens:count(source),
     createResponseTokens:count(response),shareResponseTokens:count(share),editResponseTokens:count(edited),
     editArgumentTokens:count(extra.join(' ')),svgBytes:Buffer.byteLength(original)};
   }
   stats.push({...report,coldMs:cold,medianMs:[...cold].sort((a,b)=>a-b)[2]});
  }
 }
 console.log(JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,tokenizer:'o200k_base',stats},null,2));
}finally{fs.rmSync(dir,{recursive:true})}
