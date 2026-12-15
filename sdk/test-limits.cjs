const assert=require('node:assert/strict');
const sdk=require('./index.cjs');
const source='O=(0,0);P=drag(3,1,-6,6,-6,6);outside(P,O,2);inside(P,O,5);halfplane(P,0,1,0);circle(O,2);segment(O,P)';
const p=sdk.sampleDrawing(source,0).observations.points;
assert.deepEqual(p.P,[3,1]);
for(const bad of ['inside(P,O,1)','outside(P,O,6)','halfplane(P,0,0,0)','move(P,-3,1)']){
 assert.throws(()=>sdk.createRevision(source+';'+bad,{format:'interactive-svg'}),/constraint|normal|restricted/i);
}
const r=sdk.createRevision(source,{format:'interactive-svg'});
assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source);
