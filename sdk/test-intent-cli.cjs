const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const dir=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'ddraw-intent-'));
const run=(...args)=>require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'generate-cli.cjs'),...args],{cwd:dir,encoding:'utf8',stdio:'pipe'}).trim();
try{
 const before='cut(sphere(5),plane(2,1,2,9)).linked.inverse';
 run('draw',before,'first.svg','interactive');
 const foot=JSON.parse(run('inspect','first.svg','foot'));
 assert.deepEqual(foot.object.world,[2,1,2]);
 const edit=JSON.stringify({op:'replace-plane',target:'plane',coefficients:[2,1,2,-9],sourceHash:foot.sourceHash});
 run('patch','first.svg','second.svg',edit);
 assert.equal(run('source','second.svg'),before.replace(',9)',',-9)'));
 assert.throws(()=>run('patch','second.svg','stale.svg',edit),/Source changed/);
 assert.equal(fs.existsSync(path.join(dir,'stale.svg')),false);
 run('undo','second.svg','first.svg','restored.svg');
 assert.equal(run('source','restored.svg'),before);
 assert.throws(()=>run('undo','first.svg','second.svg','wrong.svg'),/matching immediate/);
 console.log('PASS inspect, patch, stale edit and undo');
}finally{fs.rmSync(dir,{recursive:true,force:true})}
