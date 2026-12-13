// Treat the unzipped collection as a separate consumer. No access to repo
// internals except for the development copy of the browser driver.
const fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');
const {chromium}=require('../sdk/node_modules/playwright');
const root=path.resolve(process.argv[2]);
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const index=JSON.parse(read('exports.json'));
const files=index.filter(r=>r.file.endsWith('.svg'));
const problems=require(path.join(root,'sdk/studies.cjs')).studies.filter(item=>item.mode);
const library=JSON.parse(read('sdk/examples/studies/index.json'));
const cli=(...args)=>execFileSync(process.execPath,[path.join(root,'sdk/generate-cli.cjs'),...args],{cwd:root,env:{...process.env,NODE_PATH:''},encoding:'utf8'}).trim();
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const page=await browser.newPage({offline:true});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  await page.goto(pathToFileURL(path.join(root,'index.html')).href);
  assert.equal(await page.locator('#library button').count(),library.length+problems.length);
  assert.equal(files.length,library.length*6+2*problems.length);
  assert.equal(new Set(files.map(x=>x.file)).size,files.length);
  for(const entry of index){
   const data=fs.readFileSync(path.join(root,entry.file));
   assert.equal(createHash('sha256').update(data).digest('hex'),entry.sha256);
   if(!entry.revision)continue;
   const source=await page.evaluate(svg=>window.dd.recover(svg),data.toString('utf8'));
   assert.equal(source.revisionId,entry.revision);
   const id=path.basename(entry.file).replace(/-(animated|static|interactive)\.svg$/,'');
   assert.equal(source.input,read('sdk/examples/studies/'+id+'.dd').trim());
   assert.equal(entry.file,'drawings/'+source.theme+'/'+id+'-'+source.format.split('-')[0]+'.svg');
  }
  const sample='drawings/dark/altitude-animated.svg';
  const original=read(sample);
  assert.equal(cli('source',sample),cli('studies','altitude'));
  const temp=fs.mkdtempSync(path.join(root,'proof-'));
  try{
   const output=path.join(temp,'proof.svg');
   cli('edit',sample,output,'append','M=mid(A,B).below.tertiary;labels(M)');
   const portable=path.join(temp,'editable.svg');
   cli('revision-share',path.join(temp,'proof.json'),output,portable);
   const doc=await page.evaluate(svg=>window.dd.recover(svg),fs.readFileSync(portable,'utf8'));
   assert.match(doc.input,/labels\(M\)$/);
   assert.equal(doc.theme,'dark');
   assert.equal(doc.format,'animated-svg');
   assert.equal(read(sample),original);
  }finally{fs.rmSync(temp,{recursive:true})}
  assert.deepEqual(errors,[]);
  console.log('PASS',files.length,'browser imports, all export hashes, CLI edit and Studio recovery');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
