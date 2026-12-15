const sdk=require('./package'),fs=require('node:fs'),assert=require('node:assert/strict');
assert.equal(Object.keys(require('./package/package.json').dependencies||{}).length,0);
for(const file of fs.readdirSync('.').filter(f=>f.endsWith('.svg'))){
 const {manifest}=sdk.recoverRevision(fs.readFileSync(file,'utf8'));
 assert.equal(manifest.source.input,fs.readFileSync(file.split('-')[0]+'.dd','utf8'));
}
for(const [input,edit] of [
 ['A=(0,0);B=drag(1,2);segment(A,B)',{op:'rename',target:'A',id:'P'}],
 ['cut(sphere(5),plane(2,1,2,9)).linked.inverse',{op:'replace-plane',target:'cutting-plane',coefficients:[2,1,2,-9]}]
]){
 const base=sdk.createRevision(input,{format:'interactive-svg',theme:'dark',profile:{geometry:{strokeScale:1.2},animation:{labelMs:240}}});
 const next=sdk.reviseDrawing(sdk.shareRevision(base.manifest,base.artifact),edit,base.manifest.revisionId);
 assert.deepEqual(next.manifest.source.options,base.manifest.source.options);
 assert.notEqual(next.manifest.source.input,input);
 assert.ok(sdk.rebuildRevision(next.manifest).artifact===next.artifact);
 assert.ok(sdk.undoDrawing(next.manifest,base.manifest).artifact===base.artifact);
}
console.log(fs.readdirSync('.').filter(f=>f.endsWith('.svg')).length,'portable sources and two offline edit, rebuild and undo cycles passed');
