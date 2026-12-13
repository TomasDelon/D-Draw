// Independent checks for follow-ups to the 18 complete candidate drawings
// with successful edit lineage. This does not assess label placement.
const assert=require('node:assert/strict');
const path=require('node:path');
const dir=path.resolve(process.argv[2]);
const {sampleDrawing}=require(path.resolve(process.argv[3]||'output/cycle/frozen/package','motion.cjs'));
const source=id=>require(path.join(dir,'newR'+id+'.json')).source.input;
const sample=(id,t=0)=>sampleDrawing(source(id),t).observations;
const points=(id,t)=>sample(id,t).points;
const near=(x,y)=>assert(Math.abs(x-y)<1e-6);
const length=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const {D,E,F}=points('01');
assert.deepEqual([D,E,F],[[3,0],[5,2],[2,2]]);
assert.match(source('02'),/segment\(P,H\)/);
near(points('02').P[0],points('02').H[0]);
for(const id of ['I','J']){
 const p=points('04');
 near(length(p[id],p.O),5);
 near(length(p[id],p.Q),3);
}
assert.deepEqual(points('06').O,[2,3]);
for(let i=0;i<=96;i++){
 const section=sample('09',i/96);
 near(length(section.center,section.points.C),0);
 const {X,P,T}=points('16',i/96);
 near(X[0],P[0]);near(P[1],Math.sin(P[0]));near((T[1]-P[1])/(T[0]-P[0]),Math.cos(P[0]));
}
near(length(points('11').A,points('11').G),7);
assert.match(source('11'),/label\(M,Seven\)/);
near(length(points('13').A,points('13').M),Math.sqrt(13));
assert.match(source('18'),/label\(K,OneSixth\)/);
for(const p of [points('20').A,points('20').B]){
 near(p[1],2);near(Math.abs(p[0]-1),2);
}
near(length(points('22').B,points('22').O),5);
assert.match(source('22'),/Five_m/);
assert.deepEqual(points('25').R,[2,0]);
assert.deepEqual(points('27').B,[0,-2]);
for(const [id,expected] of Object.entries({
 '29':'AB AC DB CD','30':'NNb NYa YNb YYa','32':'RW WL','33':'RA RB AC AD BE','34':'I1H1 I1H2 I2H2 H1O H2O'})){
 const actual=sample(id).edges.map(e=>e.from+e.to+e.label);
 assert.deepEqual(actual.sort(),expected.split(' ').sort());
}
assert(sample('30').nodes.every(n=>n.final));
assert(sample('32').nodes.some(n=>n.id==='S'));
console.log('PASS 18 candidate follow-up checks including 97 moving center and tangent states');
