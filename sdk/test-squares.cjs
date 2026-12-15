const assert=require('node:assert/strict');
const sdk=require('./index.cjs');
const source=require('fs').readFileSync(__dirname+'/examples/verification/squares.dd','utf8');
const shapes=sdk.expandDrawing(source).spec.shapes;
for(let i=0;i<=24;i++){
 const p=sdk.sampleDrawing(source,i/24).observations.points;
 const areas=shapes.slice(0,3).map(shape=>{
  const [a,b,c,d]=shape.points.map(k=>p[k]);
  const x=b[0]-a[0],y=b[1]-a[1];
  for(const [u,v] of [[a,d],[b,c]])assert.ok(Math.hypot(v[0]-u[0]-y,v[1]-u[1]+x)<1e-8);
  return x*x+y*y;
 });
 assert.ok(Math.abs(areas[0]+areas[2]-areas[1])<1e-8);
 if(!i)assert.deepEqual(areas,[9,25,16]);
}
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=sdk.createRevision(source,{format});
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source);
}
assert.throws(()=>sdk.expandDrawing('A=(0,0);square(A,A)'),/distinct/);
const reversed='A=(0,0);B=(3,0);square(B,A)';
const ids=sdk.expandDrawing(reversed).spec.shapes[0].points;
const points=sdk.sampleDrawing(reversed,0).observations.points;
assert.deepEqual(ids.map(id=>points[id]),[[3,0],[0,0],[0,3],[3,3]]);
