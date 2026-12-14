const assert=require('node:assert/strict');
const {sampleDrawing,createRevision,shareRevision,recoverRevision,inspectDrawing}=require('./index.cjs');
const source=`def(alt,X,Y,P)
 H=foot(P,X,Y)
 segment(P,H).dash
end()
A=(-3,0);B=(1,0);C=drag(-2,1);D=(1,3)
use(alt,L,A,B,C)
use(alt,R,B,D,C)
segment(A,B);segment(B,D)
move(C,-1,2)`;
const points=(s,t)=>sampleDrawing(s,t).observations.points;
const initial=points(source,0);
assert.deepEqual(initial.L_H,[-2,0]);
assert.deepEqual(initial.R_H,[1,1]);
const revised=source.replace('L,A,B,C','L,A,B,D');
for(const t of [0,.3,.5,1]){
 const a=points(source,t),b=points(revised,t);
 assert.deepEqual(a.R_H,b.R_H);
 assert.deepEqual(b.L_H,[1,0]);
}
assert.deepEqual(inspectDrawing(source,{target:'R_H'}).object.parents,['C','B','D']);
assert.throws(()=>points(source.replace('H=foot(P,X,Y)','use(alt,Z,X,Y,P)'),0),/recursive|nested/);
assert.throws(()=>points(source.replace('R,B,D','L,B,D'),0),/prefix/);
assert.throws(()=>points(source.replace('H=foot(P,X,Y)','H=foot(C,X,Y)'),0),/undeclared/);
assert.throws(()=>points(source+';use(alt,X,A,B,C)'.repeat(65),0),/prefix|limit/);
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=createRevision(source,{format});
 assert.equal(recoverRevision(shareRevision(r.manifest,r.artifact)).manifest.source.input,source);
}
console.log('PASS isolated definition instances, dependency inspection, bounded expansion and recovery');
