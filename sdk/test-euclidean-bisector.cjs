const assert=require('node:assert/strict');
const sdk=require('./index.cjs');
const source='A=drag(-2,0,-3,-1,-1,1);B=drag(2,1,1,3,0,2);bisector(A,B).dash;move(A,-1,1);move(B,3,2);lock()';
const graph=sdk.expandDrawing(source).spec;
assert.equal(graph.shapes[0].type,'line');
assert.equal(graph.shapes[0].dashed,true);
for(const t of [0,.2,.5,1]){
 const p=sdk.sampleDrawing(source,t).observations.points;
 const [m,q]=graph.shapes[0].points.map(id=>p[id]);
 for(const k of [-2,0,1.5]){
  const x=m.map((v,i)=>v+k*(q[i]-v));
  const distance=a=>Math.hypot(...x.map((v,i)=>v-a[i]));
  assert.ok(Math.abs(distance(p.A)-distance(p.B))<1e-8);
 }
}
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=sdk.createRevision(source,{format});
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source);
}
assert.throws(()=>sdk.expandDrawing('A=(0,0);bisector(A,A)'),/distinct/);
console.log('PASS moving perpendicular bisector, both sides and revision recovery');
