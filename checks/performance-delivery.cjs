// Run from an extracted delivery after unpacking SDK.tgz in the same folder.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const root=path.resolve(process.argv[2]);
const read=file=>fs.readFileSync(path.join(root,file));
const json=file=>JSON.parse(read('evidence/'+file+'.json'));
for(const line of read('SHA256SUMS').toString().trim().split('\n')){
 const [hash,file]=line.split('  ');
 assert.equal(createHash('sha256').update(read(file)).digest('hex'),hash,file);
}
const sdk=require(path.join(root,'package'));
const files=['Trefoil.svg',...fs.readdirSync(path.join(root,'examples')).filter(f=>f.endsWith('.svg')).map(f=>'examples/'+f)];
assert.equal(files.length,7);
for(const file of files){
 const svg=read(file).toString();
 const {manifest}=sdk.recoverRevision(svg);
 const {artifact}=sdk.rebuildRevision(manifest);
 assert.ok(sdk.shareRevision(manifest,artifact)===svg,file);
 if(file.includes('animated'))assert.doesNotMatch(svg,/<script\b/);
 if(file.startsWith('Trefoil'))assert.ok(read('Trefoil.html').toString().endsWith(svg));
}
const gif=path.join(root,'examples/Rotation.gif');
const frames=execFileSync('ffmpeg',['-v','error','-i',gif,'-f','framemd5','-'],{encoding:'utf8'}).split('\n').filter(l=>l&&!l.startsWith('#')).map(l=>l.split(',').pop());
assert.equal(frames.length,144);
assert.ok(new Set(frames).size>=70);
const runs=json('paired').concat(json('repeated')).filter(r=>r.name.startsWith('speed/'));
assert.equal(runs.length,12);
assert.ok(runs.every(r=>r.median<23&&r.p95<35&&r.ms.length===49));
const views=json('fidelity/results');
assert.equal(views.length,56);
assert.ok(views.every(v=>v.mean<.5));
console.log('Archive hashes, 7 SVG rebuilds, 144 GIF frames, 12 timing records and 56 camera samples passed');
