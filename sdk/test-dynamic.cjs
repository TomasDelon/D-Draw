const assert=require('node:assert/strict');
const {sampleDrawing}=require('./motion.cjs');
const {createRevision,shareRevision,recoverRevision}=require('./revision.cjs');

const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' differs from '+expected);
const lineCircle=[
 'O=(0,0);H=(0,-4);I=(0,4);A=slide(H,I,.5);B=shift(A,1,0).hide',
 'circle(O,3);line(A,B);L=intersectLine(A,B,O,3,-1);R=intersectLine(A,B,O,3,1)',
 'move(A,0,4);names(L,R);view(-5,5,-5,5)'
].join(';');
const sample=(source,phase)=>sampleDrawing(source,phase);
const center=sample(lineCircle,0);
assert.deepEqual(center.observations.points.L,[-3,0]);
assert.deepEqual(center.observations.points.R,[3,0]);
const tangent=sample(lineCircle,1/3);
for(const name of ['L','R']){
 near(tangent.observations.points[name][0],0);
 near(tangent.observations.points[name][1],3);
}
const missing=sample(lineCircle,.5);
assert.equal(missing.observations.points.L,null);
assert.equal(missing.observations.points.R,null);
assert.doesNotMatch(missing.svg,/>[LR]<\/text>/);
assert.deepEqual(sample(lineCircle,1).observations.points.L,[-3,0]);
console.log('PASS moving line–circle branches and tangency');

const lines=[
 'A=(-4,0);B=(4,0);C=(0,1);D=drag(1,0,.9,1.1,0,2)',
 'line(A,B);line(C,D).secondary;P=meet(A,B,C,D);names(P);view(-5,5,-2,3)',
 'move(D,1,2)'
].join(';');
near(sample(lines,0).observations.points.P[0],1);
near(sample(lines,.5).observations.points.P[0],-1);
const parallel=sample(lines,.25);
assert.equal(parallel.observations.points.P,null);
assert.equal(parallel.observations.intersections.P,'parallel');
assert.match(parallel.svg,/>P: parallel lines</);
const out=sample(lines,.24);
assert.equal(out.observations.points.P,null);
assert.equal(out.observations.intersections.P,'out of view');
assert.match(out.svg,/>P: out of view</);
assert.match(sample(lines,1).svg,/>P<\/text>/);
console.log('PASS moving line intersections report parallel and out-of-view states');


const projection=[
 'A=drag(0,0,-2,2,-1,1);B=shift(A,1,1);P=(0,2);F=foot(P,A,B)',
 'line(A,B);segment(P,F);move(A,1,-1);view(-4,4,-3,4)'
].join(';');
const {points:translated}=sample(projection,.5).observations;
assert.deepEqual(translated.F,[2,0]);
assert.throws(()=>sample('A=(0,0);B=drag(1,1,-2,2,-2,2);P=(1,2);F=foot(P,A,B)',0),/may collapse/);
console.log('PASS projections onto a translating line');

const circles=require('node:fs').readFileSync(require('node:path').join(__dirname,'examples/studies/cycle-plane-common-chord.dd'),'utf8');
for(const [radius,source] of [[1,circles],[1.25,circles.replace('circle(Q,1)','circle(Q,1.25)').replaceAll('Q,1,','Q,1.25,')]]){
 for(let i=0;i<=24;i++){
  const phase=i/24, x=-3*Math.cos(2*Math.PI*phase);
  const {observations}=sample(source,phase);
  const {Q,L,R}=observations.points;
  near(x,Q[0]);
  if(Math.abs(x)<2-radius-1e-8){
   assert.equal(L,null);
   assert.equal(R,null);
  }else{
   for(const p of [L,R]){
    near(Math.hypot(...p),2);
    near(Math.hypot(p[0]-x,p[1]),radius);
   }
   assert.ok(Math.sign(Q[0])*L[1]>=0&&Math.sign(Q[0])*R[1]<=0);
  }
 }
}
assert.deepEqual(sample(circles,0).observations.points.L,[-2,0]);
assert.deepEqual(sample(circles,0).observations.points.R,[-2,0]);
for(const source of [lineCircle,lines,circles])for(const format of ['static-svg','interactive-svg','animated-svg']){
 const revision=createRevision(source,{format});
 assert.deepEqual(recoverRevision(shareRevision(revision.manifest,revision.artifact)),revision);
 if(format==='animated-svg'){
  assert.match(revision.artifact,/attributeName="visibility" calcMode="discrete" keyTimes="0;/);
  assert.doesNotMatch(revision.artifact,/<script|NaN|Infinity/);
 }
}
assert.throws(()=>sample(lineCircle+';X=mid(L,R)',0),/conditional intersection/);
assert.throws(()=>sample(lineCircle+';trace(L)',0),/conditional intersection/);
assert.throws(()=>sample(lineCircle+';x(L)',0),/conditional intersection/);
console.log('PASS common chord geometry, absent nodes, and editable revisions');
