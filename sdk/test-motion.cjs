const assert=require('node:assert/strict');
const {sampleDrawing,createRevision,rebuildRevision,generateDiagram}=require('./index.cjs');
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y);
const at=(s,t)=>sampleDrawing(s,t).observations;
const spin='O=(0,0);A=on(O,2,0);B=rotate(A,90);M=mid(A,B);circle(O,2);polygon(O,A,B);spin(A);time(4)';
const {points:p}=at(spin,.25);
near(p.A[0],0);near(p.A[1],2);near(p.B[0],-2);near(p.M[0],-1);near(p.M[1],1);
const vectors='A=drag(2,1);B=(1,2);C=sum(A,B);D=diff(A,B);G=centroid(A,B,C);move(A,1,2)';
const v=at(vectors,.5).points;
assert.deepEqual(v.C,[2,4]);assert.deepEqual(v.D,[0,0]);near(v.G[0],4/3);
const reflection='A=(-2,0);B=(2,0);P=drag(1,1);Q=reflect(P,A,B);move(P,2,2)';
assert.deepEqual(at(reflection,.5).points.Q,[2,-2]);
const inverse='O=(0,0);A=ring(O,2,0,1,3);B=inverse(A,O,2)';
near(at(inverse,0).points.B[0],2);
const projection='project(3,4,1,0);move(direction,90)';
near(at(projection,.5).projection[1],4);
const study='secant(sin,0,2);move(Q,0)';
near(at(study,.5).secantSlopes[1],1);
const parabola='normal([0,0,.5],-1);move(P,1)';
near(at(parabola,.25).slopes.P,0);
for(const [text,op,result] of [
 ['A=drag(1,0,-3,3,-3,3)','ellipse(A,1,2)',[0,2]],
 ['A=drag(0,0,-3,3,-3,3)','wave(A,2,1,1,2)',[2,0]],
 ['A=drag(-2,0,-3,3,-1,3)','flight(A,2,0,2)',[0,2]],
 ['O=(0,0);A=on(O,2,0)','swing(A,180)',[0,2]]
]){
 const q=at(text+';'+op,.25).points.A;
 q.forEach((v,i)=>near(v,result[i]));
}
for(const input of [study,parabola,spin,projection,reflection]){
 const a=createRevision(input,{format:'animated-svg'});
 assert.match(a.artifact,/^<svg\b[^>]* xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
 assert.equal(sampleDrawing(input,0).svg,generateDiagram(input,{format:'static-svg'}).svg);
 assert.match(a.artifact,/<animate/);
 assert.doesNotMatch(a.artifact,/<script|NaN|Infinity|undefined/);
 assert.equal(rebuildRevision(a.manifest).artifact,a.artifact);
 assert.deepEqual(at(input,0),at(input,1));
}
assert.throws(()=>generateDiagram('A=drag(0,0)',{format:'animated-svg'}),/motion/);
assert.throws(()=>sampleDrawing('A=drag(0,0);move(A,20,20)',.5),/outside/i);
assert.throws(()=>sampleDrawing(spin,-.2),/phase/);
console.log('PASS control trajectories, dependent geometry, secant limit, loop closure and immutable playback');
const lissajous='P=drag(0,0,-3,3,-2,2);wave(P,3,2,2,3);trace(P).secondary';
assert.match(generateDiagram(lissajous,{format:'static-svg'}).svg,/<polyline points="[^"]{500,}"/);
assert.equal(sampleDrawing(lissajous,0).svg,generateDiagram(lissajous,{format:'static-svg'}).svg);
assert.throws(()=>generateDiagram(lissajous.replace(',2,3)',',2.2,3)')),/frequency/);
assert.throws(()=>generateDiagram('A=drag(1,2);trace(A)'),/motion/);
assert.throws(()=>generateDiagram('A=drag(0,0);wave(A,3,2,2,3)'),/domain/);
assert.throws(()=>generateDiagram('tangent(sin,0);move(P,8)'),/domain/);
assert.throws(()=>generateDiagram('A=drag(0,0);spin(A)'),/angular/);
// The label must follow its own point without jumping to a new side in one frame.
for(const key of ['limit','chord-slope']){
 const source=require('./studies.cjs').readStudy(key);
 const sample=require('./motion.cjs').drawingSampler(source);
 let previous;
 for(let i=0;i<=96;i++){
  const {svg}=sample.sample(i/96);
  const points=[...svg.matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g)].map(m=>m.slice(1).map(Number));
  const labels=[...svg.matchAll(/<text [^>]+transform="translate\(([^ ]+) ([^)]+)\)"[^>]*>[PQ]</g)].map(m=>m.slice(1).map(Number));
  assert.equal(labels.length,2);
  const offsets=labels.map((p,j)=>p.map((x,k)=>x-points[j][k]));
  for(const [j,p] of offsets.entries()){
   assert.ok(Math.hypot(...p)>15);
   if(previous)assert.ok(Math.hypot(...p.map((x,k)=>x-previous[j][k]))<10,key+' label jumped at '+i);
  }
  previous=offsets;
 }
}
console.log('PASS continuous secant label offsets through coincidence and loop closure');
