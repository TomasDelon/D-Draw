const assert=require('node:assert/strict');
const {sampleDrawing,createRevision,reviseRevision,shareRevision,recoverRevision}=require('./index.cjs');

const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' vs '+expected);
const arc='O=(0,0);P=arc(O,2,150,270,240);Q=arc(O,2,150,270,180);swing(P,-90);swing(Q,90);names(P,Q)';
const points=(source,phase)=>sampleDrawing(source,phase).observations.points;
const initial=points(arc,0);
near(initial.P[0],-1);near(initial.P[1],-Math.sqrt(3));
near(initial.Q[0],-2);near(initial.Q[1],0);
const extremes=points(arc,.5);
near(extremes.P[0],-Math.sqrt(3));near(extremes.P[1],1);
near(extremes.Q[0],0);near(extremes.Q[1],-2);
assert.deepEqual(points(arc,1),initial);
assert.throws(()=>points(arc.replace('270,240','270,300'),0),/initial angle.*within the arc/i);
assert.throws(()=>points(arc.replace('swing(P,-90)','swing(P,-91)'),0),/motion domain/);
assert.throws(()=>points(arc.replace('swing(Q,90)','swing(Q,91)'),0),/motion domain/);
const revision=createRevision(arc,{format:'interactive-svg'});
const edited=reviseRevision(revision.manifest,[{op:'replace',path:'/input',value:arc.replace('270,240','270,225').replace('swing(P,-90)','swing(P,-75)')}]);
near(points(edited.manifest.source.input,0).P[0],-Math.sqrt(2));
assert.deepEqual(recoverRevision(shareRevision(edited.manifest,edited.artifact)),edited);

console.log('PASS independent arc starts, signed swings, endpoints, and revision');

const secantSource=initial=>[
 'O=(0,0);H=(0,0);I=(0,4);A=slide(H,I,'+initial+');B=shift(A,1,0).hide',
 'circle(O,3);line(A,B);L=intersectLine(A,B,O,3,-1);R=intersectLine(A,B,O,3,1)',
 'segment(O,L).warning;segment(O,R).tertiary;names(L,R);view(-5,5,-5,5)'
].join(';');
const secant=secantSource(0)+';move(A,0,4)';
for(const [phase,status,y] of [[0,'visible',0],[1/3,'tangent',3],[.5,'disjoint',4],[2/3,'tangent',3],[1,'visible',0]]){
 const q=sampleDrawing(secant,phase).observations;
 assert.deepEqual(q.intersections,{L:status,R:status});
 if(status==='disjoint'){
  assert.equal(q.points.L,null);assert.equal(q.points.R,null);
 }else{
  const x=y===0?3:0;
  near(q.points.L[0],-x);near(q.points.R[0],x);
  near(q.points.L[1],y);near(q.points.R[1],y);
 }
}
assert.deepEqual(sampleDrawing(secantSource(.75),0).observations.intersections,{L:'tangent',R:'tangent'});
const reversed=secant.replaceAll('intersectLine(A,B','intersectLine(B,A');
near(points(reversed,0).L[0],3);near(points(reversed,0).R[0],-3);
for(const operation of ['X=mid(L,R)','trace(L)','x(L)'])
 assert.throws(()=>sampleDrawing(secant+';\n'+operation,0),/line 2:.*conditional intersection/i);
console.log('PASS directed secant branches, cold tangency, reversal, and unsupported dependencies');

const spatial='space();H=plane(0,0,1,1);P=(1,2,3);F=foot(P,H);M=mid(P,F);slide(H,-2,2);segment(P,F);names(F,M);view(0,0)';
const spatialRevision=createRevision(spatial,{format:'animated-svg'});
const spatialEdit=reviseRevision(spatialRevision.manifest,[
 {op:'replace',path:'/input',value:spatial.replace('plane(0,0,1,1)','plane(0,0,1,0)')}
]);
assert.deepEqual(points(spatialEdit.manifest.source.input,0).F,[1,2,0]);
assert.deepEqual(points(spatialEdit.manifest.source.input,0).M,[1,2,1.5]);
assert.deepEqual(recoverRevision(shareRevision(spatialEdit.manifest,spatialEdit.artifact)),spatialEdit);
console.log('PASS revised plane offset, spatial projection, midpoint, and recovery');

// A free midpoint can drive a rigid translation when both endpoints are
// explicitly defined as offsets. The ordinary mid(A,B) remains derived.
const rigid='M=drag(0,0,-3,3,-3,3);A=shift(M,-2,-1);B=shift(M,2,1);N=mid(A,B);segment(A,B);move(M,2,1);view(-6,6,-5,5)';
for(const phase of [0,.125,.25,.5,.75,1]){
 const {M,A,B,N}=points(rigid,phase);
 near(N[0],M[0]);near(N[1],M[1]);
 near(B[0]-A[0],4);near(B[1]-A[1],2);
}
console.log('PASS explicit midpoint-driven rigid translation');
