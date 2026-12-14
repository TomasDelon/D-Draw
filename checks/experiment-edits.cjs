const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const target=path.resolve(process.argv[2]||'sdk');
const {readStudy}=require(path.join(target,'studies.cjs'));
const {createRevision,reviseRevision,shareRevision,recoverRevision}=require(target);
const pairs=[
 ['oblique-sphere','ring-section'],
 ['cycle-local-saddle','cycle-local-wave'],
 ['cycle-maplab-collapse','cycle-maplab-square'],
 ['physicslab-pendulum','physicslab-damped-pendulum'],
 ['physicslab-critical-angle','physicslab-reversed-media'],
 ['physicslab-odd-harmonics','physicslab-beats']
];
const evidence=[];
for(const [a,b] of pairs){
 const original=createRevision(readStudy(a),{format:'interactive-svg',theme:'dark'});
 const input=readStudy(b);
 const patch=[{op:'replace',path:'/input',value:input}];
 const changed=reviseRevision(original.manifest,patch);
 const svg=shareRevision(changed.manifest,changed.artifact);
 const result=recoverRevision(svg);
 assert.equal(result.manifest.parentRevisionId,original.manifest.revisionId);
 assert.equal(result.manifest.source.input,input);
 assert.equal(changed.artifact,createRevision(input,{format:'interactive-svg',theme:'dark'}).artifact);
 evidence.push({a,b,parent:original.manifest.revisionId,patch,id:result.manifest.revisionId});
}
fs.writeFileSync(path.resolve(process.argv[3]||'output/b','edits.json'),JSON.stringify(evidence,null,2)+'\n');
console.log('PASS',evidence.length,'editable transformations');
