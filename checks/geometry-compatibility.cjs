const assert=require('node:assert/strict');
const {rebuildRevision,shareRevision,recoverRevision}=require('../sdk');
for(const manifest of require('./fixtures/geometry-2e57dce.json')){
 const revision=rebuildRevision(manifest);
 const result=recoverRevision(shareRevision(manifest,revision.artifact));
 assert.equal(result.manifest.revisionId,manifest.revisionId);
}
console.log('PASS legacy planar point, meet and secant manifests');
