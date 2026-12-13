const assert=require('node:assert/strict');
const {sampleDrawing,createRevision,shareRevision,recoverRevision}=require('./index.cjs');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b);
const cut='space();S=sphere(3);H=plane(1,1,1,1);cut(S,H).radius';
const q=sampleDrawing(cut,0).observations;
near(q.radius,Math.sqrt(26/3));near(q.center[0],1/3);
for(let i=0;i<=100;i++){
 const a=sampleDrawing(cut,i/100).observations;
 near(a.radius**2+a.offset**2,9);
 near(a.center.reduce((a,b)=>a+b),a.offset*Math.sqrt(3));
}
const scene='space();O=(0,0,0);A=(1,1,1);B=(1,-1,0);H=plane(0,0,1,0);F=foot(A,H);N=cross(A,B);vector(O,N);segment(A,F)';
assert.deepEqual(sampleDrawing(scene,0).observations.points.F,[1,1,0]);
assert.deepEqual(sampleDrawing(scene,0).observations.points.N,[1,1,-2]);
const line=sampleDrawing('space();H=plane(0,0,1,0);K=plane(1,0,0,1);meet(H,K)',0).observations.line;
near(line.origin[0],1);near(line.origin[2],0);near(Math.abs(line.direction[1]),1);
for(const s of [cut,scene,'space();cube(2)','space();pyramid(2,3)','space();helix(1,2,2)','space();surface(saddle,1)']){
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const r=createRevision(s,{format});
  assert.deepEqual(recoverRevision(shareRevision(r.manifest,r.artifact)),r);
  assert.doesNotMatch(r.artifact,/NaN|undefined|Infinity/);
  assert.equal(r.artifact.includes('<script'),format==='interactive-svg');
  assert.equal(r.artifact.includes('<animate'),format==='animated-svg');
 }
}
for(const s of ['H=plane(0,0,0,1)','cube(-1)','S=sphere(2);H=plane(1,0,0,3);cut(S,H)','H=plane(1,1,1,0);meet(H,H)','P=(1,2,3);P=(1,1,1)','vector(A,B)','surface(eval,2)','helix(1,2,999)'])
 assert.throws(()=>sampleDrawing('space();'+s,0),s);
console.log('PASS spatial geometry, projections, sections, recovery and script-free playback');
assert.throws(()=>sampleDrawing(cut+';P=(0,0,0);F=foot(P,H)',0),/moving section plane/);
const tiny=sampleDrawing('space();A=(0.0000000000001,0,0)',0);
assert.doesNotMatch(tiny.svg,/NaN|Infinity/);
assert.match(sampleDrawing('space();pyramid(2,3).fill',0).svg,/polygon stroke="none"/);
assert.match(sampleDrawing(cut+'.fill',0).svg,/fill-opacity="0.28"/);
