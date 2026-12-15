const assert=require('node:assert/strict');
const sdk=require('./index.cjs');
const source='A=(0,0);B=(3,0);P=drag(-3,2,-4,6,1,3);Q=nearest(P,A,B);segment(P,Q);segment(A,B);move(P,5,2)';
for(const t of [0,.125,.25,.375,.5,.75,1]){
 const {P,Q}=sdk.sampleDrawing(source,t).observations.points;
 assert.deepEqual(Q,[Math.max(0,Math.min(3,P[0])),0]);
}
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=sdk.createRevision(source,{format});
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source);
}
