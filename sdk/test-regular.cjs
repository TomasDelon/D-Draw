const assert=require('node:assert/strict');
const sdk=require('./index.cjs');
const base='O=(0,0);P=on(O,3,0);';
const square=base+'regular(O,P,4);Q=vertex(O,P,4,1);segment(O,Q);spin(P)';
const at=(s,t)=>sdk.sampleDrawing(s,t).observations.points;
const close=(p,q)=>assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])<1e-8,JSON.stringify([p,q]));
close(at(square,0).Q,[0,3]);
close(at(square,.25).Q,[-3,0]);
for(let n=3;n<=12;n++)for(let k=1;2*k<n;k++){
 const input=base+'regular(O,P,'+n+','+k+');spin(P)';
 const {shapes}=sdk.expandDrawing(input).spec;
 assert.equal(new Set(shapes.flatMap(s=>s.points)).size,n);
 for(const t of [0,.17,.5]){
  const p=at(input,t);
  for(const s of shapes)for(const [i,id] of s.points.entries()){
   const [x,y]=p[id],[u,v]=p[s.points[(i+1)%s.points.length]];
   assert.ok(Math.abs(Math.hypot(x,y)-3)<1e-8);
   assert.ok(Math.abs(Math.hypot(x-u,y-v)-6*Math.sin(Math.PI*k/n))<1e-8);
  }
 }
}
const moving='O=drag(0,0);P=(3,0);regular(O,P,6,2);Q=vertex(O,P,6,3);move(O,1,1)';
close(at(moving,.5).Q,[-1,2]);
for(const raw of ['2','13','4.5','6,3','5,0','8,1.5'])assert.throws(()=>at(base+'regular(O,P,'+raw+')',0),/order|step/);
assert.throws(()=>at(base+'Q=vertex(O,P,4,4)',0),/index/);
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=sdk.createRevision(moving,{format});
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,moving);
}
console.log('PASS all regular polygon orders, star cycles, moving centers and recovery');
const sample=sdk.compileSampler(square,{theme:'dark'});
for(const t of [0,.5,.75,.13,.13,1,0])assert.deepEqual(sample(t),sdk.sampleDrawing(square,t,{theme:'dark'}));
assert.throws(()=>sample(1.5),/phase/);
const fan='A=(0,0);B=drag(2,0,-2,2,0,3);segment(A,B);names(A).range';
assert.equal(sdk.expandDrawing(fan).spec.points[0].labelSide,'below');
assert.equal(sdk.expandDrawing(fan.replace('(0,0)','(0,0).left')).spec.points[0].labelSide,'left');
