const assert=require('node:assert/strict');
const sdk=require('./index.cjs');
const source='A=(0,0);B=(4,0);P=slide(A,B,0);Q=on(A,2,0);segment(A,P);vector(A,Q);move(P,1);swing(Q,90);during(P,0,.5,linear);during(Q,.25,.75,smooth);once();time(4)';
const sample=sdk.compileSampler(source);
for(const t of [1,0,.25,.5,.75,.9,.125,1]){
 const {P,Q}=sample(t).observations.points;
 assert.ok(Math.abs(P[0]-Math.min(4,8*t))<1e-8);
 assert.ok(Math.abs(Math.hypot(...Q)-2)<1e-8);
 if(t>=.75)assert.ok(Math.abs(Q[1]-2)<1e-8);
 if(t<=.25)assert.ok(Math.abs(Q[0]-2)<1e-8);
}
const r=sdk.createRevision(source,{format:'animated-svg'});
assert.doesNotMatch(r.artifact,/indefinite|<script/);
assert.match(r.artifact,/fill="freeze"/);
assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source);
assert.throws(()=>sdk.expandDrawing(source.replace('0,.5,linear','.6,.5,linear')),/interval/);
