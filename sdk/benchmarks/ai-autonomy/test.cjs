const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {spawnSync}=require('node:child_process');
const {build}=require('./fixtures/build.cjs');
const {evaluate}=require('./evaluator.cjs');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'md-autonomy-test-'));
build(root);
let count=0;
function test(name,fn){fn();count++;console.log('PASS '+name)}
const read=id=>JSON.parse(fs.readFileSync(path.join(root,id+'.json'),'utf8'));
function changed(id,mutate,check) {
  const file=path.join(root,id+'.json'), original=fs.readFileSync(file);
  const c=read(id); mutate(c); fs.writeFileSync(file,JSON.stringify(c));
  try {const report=evaluate({directory:root,tasks:[id]});assert.equal(report.passed,false);if(check)check(report);}
  finally {fs.writeFileSync(file,original)}
}
test('all six handwritten fixtures pass deterministic dimensions; browser never passes',()=>{
  const r=evaluate({directory:root});
  assert.equal(r.passed,true,JSON.stringify(r));assert.equal(r.results.length,6);
  assert.equal(r.dimensions.visualInteraction.passed,0);assert.equal(r.dimensions.visualInteraction.notRun,6);
  assert.equal(r.results[1].checks.find(c=>c.evidence?.samples).evidence.samples,625);
});
test('wrong route fails even with correct artifact',()=>changed('recipe',c=>c.route='direct'));
test('wrong recipe fails',()=>changed('recipe',c=>c.input='triangle'));
test('wrong midpoint dependency fails',()=>changed('midpoint',c=>c.input.points[2].points=['A','A']));
test('wrong midpoint readout label fails',()=>changed('midpoint',c=>c.input.readouts[0].label='MA'));
test('wrong midpoint readout link fails',()=>changed('midpoint',c=>c.input.readouts[0].link='M'));
test('hidden midpoint fails',()=>changed('midpoint',c=>c.input.points[2].visible=false));
test('modified parent source fails lineage',()=>changed('revision',c=>c.parent.source.input.title='forged'));
test('unrequested patch fails',()=>changed('revision',c=>c.patch[0].value=1.3));
test('hybrid placement change fails',()=>changed('hybrid',c=>c.input.layers[0].x=9));
test('artifact tampering fails',()=>{
  const file=path.join(root,'recipe.svg'),old=fs.readFileSync(file);
  fs.appendFileSync(file,' ');
  try{assert.equal(evaluate({directory:root,tasks:['recipe']}).passed,false)}finally{fs.writeFileSync(file,old)}
});
test('direct wrong mathematics fails despite accepted matching bytes',()=>{
  const file=path.join(root,'direct.svg'),old=fs.readFileSync(file);
  try {changed('direct',c=>{c.input.svg=c.input.svg.replace('height="50"','height="51"');fs.writeFileSync(file,c.input.svg)})}
  finally{fs.writeFileSync(file,old)}
});
test('Python optimization environment cannot disable artwork assertions',()=>{
  const previous=process.env.PYTHONOPTIMIZE;process.env.PYTHONOPTIMIZE='1';
  const file=path.join(root,'direct.svg'),old=fs.readFileSync(file);
  try {changed('direct',c=>{c.input.svg=c.input.svg.replace('height="50"','height="51"');fs.writeFileSync(file,c.input.svg)})}
  finally {fs.writeFileSync(file,old);if(previous===undefined)delete process.env.PYTHONOPTIMIZE;else process.env.PYTHONOPTIMIZE=previous}
});
test('direct CSS concealment fails artwork oracle',()=>{
  const file=path.join(root,'direct.svg'),old=fs.readFileSync(file);
  try {changed('direct',c=>{c.input.svg=c.input.svg.replace('id="bar-0"','id="bar-0" opacity="0"');fs.writeFileSync(file,c.input.svg)})}
  finally{fs.writeFileSync(file,old)}
});
test('HTML changed source fails',()=>changed('html',c=>c.input.vector.initial=[1,1]));
test('HTML external resource fails',()=>{
  const file=path.join(root,'html.html'),old=fs.readFileSync(file);
  fs.appendFileSync(file,'<script src="https://example.invalid/remote.js"></script>');
  try {const r=evaluate({directory:root,tasks:['html']});assert.equal(r.passed,false);
    assert(r.results[0].checks.some(c=>c.dimension==='correctness'&&c.status==='failed'));
  } finally {fs.writeFileSync(file,old)}
});
test('unknown generation settings fail',()=>changed('recipe',c=>c.options.unrecognized=true));
test('fixture CLI refuses existing directories',()=>{
  const r=spawnSync(process.execPath,[path.join(__dirname,'fixtures/build.cjs'),root],{encoding:'utf8'});
  assert.notEqual(r.status,0);assert(r.stderr.includes('Refusing to overwrite'));
});
test('attestation mismatch fails',()=>changed('direct',c=>c.input.profileHash='0'.repeat(64)));
test('absolute and traversal artifact paths fail',()=>{
  changed('recipe',c=>c.artifact=path.join(root,'recipe.svg'));
  changed('recipe',c=>c.artifact='../outside.svg');
});
test('symlink escape fails',()=>{
  const outside=path.join(os.tmpdir(),path.basename(root)+'-outside.svg');fs.writeFileSync(outside,'<svg/>');
  fs.symlinkSync(outside,path.join(root,'escape.svg'));
  changed('recipe',c=>c.artifact='escape.svg');
});
test('malformed and missing tasks produce failed JSON reports',()=>{
  const file=path.join(root,'broken.json');fs.writeFileSync(file,'{');
  assert.equal(evaluate({files:{recipe:file},tasks:['recipe']}).passed,false);
  assert.equal(evaluate({directory:path.join(root,'missing')}).passed,false);
});
test('task-specific files work and explicit selection prevents partial full-suite success',()=>{
  const files={recipe:path.join(root,'recipe.json')};
  assert.equal(evaluate({files,tasks:['recipe']}).passed,true);
  assert.equal(evaluate({files}).passed,false);
  assert.throws(()=>evaluate({tasks:['unknown']}));
});
test('CLI JSON, nonzero failures and task-specific files',()=>{
  const cli=(...args)=>spawnSync(process.execPath,[path.join(__dirname,'evaluator.cjs'),...args],{encoding:'utf8'});
  const good=cli('--tasks','recipe','--file','recipe='+path.join(root,'recipe.json'));
  assert.equal(good.status,0,good.stderr);assert.equal(JSON.parse(good.stdout).passed,true);
  for(const args of [[],['--tasks','wrong','--candidate',root],['--candidate',path.join(root,'absent')],['--unknown','x']]) {
    const r=cli(...args); assert.notEqual(r.status,0);assert.equal(JSON.parse(r.stdout).passed,false);
  }
});
console.log(`${count} tests passed. Temporary evidence retained at ${root}`);
