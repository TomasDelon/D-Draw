const assert=require('node:assert/strict');
const {generateDiagram,sampleDrawing,createRevision,shareRevision,recoverRevision}=require('./index.cjs');
const sphere='cut(sphere(5),plane(2,1,2,9)).linked';
const sample=(s,t=0)=>sampleDrawing(s,t,{theme:'dark'}).observations;
const draw=(s,format='static-svg')=>generateDiagram(s,{theme:'dark',format}).svg;
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' ≠ '+y);
const at=sample(sphere);
assert.deepEqual(at.center,[2,1,2]);
near(at.radius,4);near(at.area,16*Math.PI);
assert.equal(draw(sphere),draw(sphere.replace('2,1,2,9','4,2,4,18')));
assert.deepEqual(sample(sphere.replace('2,1,2,9','-2,-1,-2,-9')).center,at.center);
assert.throws(()=>sample('cut(sphere(5),plane(0,0,0,3))'),/normal/);
for(const h of [-6,-5,-3,0,3,5,6]){
 const o=sample('cut(sphere(5),'+h+').range(-6,6).linked');
 assert.equal(o.type,Math.abs(h)>5?'empty':Math.abs(h)===5?'point':'circle');
 if(o.type!=='empty')near(o.radius**2+h*h,25);
}
const torus='cut(torus(2,.7),.3).linked.range(-1,1)';
for(const h of [-1,-.7,-.3,0,.3,.7,1]){
 const o=sample(torus.replace(',.3)',','+h+')'));
 assert.equal(o.radii.length,Math.abs(h)>.7?0:Math.abs(h)===.7?1:2);
 for(const r of o.radii)near((r-2)**2+h*h,.49);
}
const screw='cut(helicoid(2,3,2),.75).linked';
const ends=sample(screw).endpoints;
near(ends[1][0],0);near(ends[1][1],2);
assert.equal(draw('S=sphere(5);H=plane(2,1,2,9);cut(S,H).linked'),draw(sphere));
assert.throws(()=>sample('cut(torus(2,.7),plane(1,1,1,0))'),/horizontal/);
assert.throws(()=>sample('cut(sphere(2),3).linked'),/range/);
for(const s of [sphere+'.inverse',torus,screw]){
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const r=createRevision(s,{theme:'dark',format});
  assert.equal(recoverRevision(shareRevision(r.manifest,r.artifact)).manifest.source.input,s);
  if(format==='animated-svg')assert.match(r.artifact,/<animate/);
  if(format!=='interactive-svg')assert.doesNotMatch(r.artifact,/<script/);
 }
 assert.deepEqual(sample(s,0),sample(s,1));
 assert.notEqual(sample(s,0).height,sample(s,.25).height);
}
const proof='S=sphere(5);H=plane(2,1,2,9);cut(S,H).linked.radius';
assert.match(draw(proof),/data-foot/);
assert.match(draw(proof,'animated-svg'),/data-radius/);
const triangle=sample(proof);
const norm=p=>Math.hypot(...p);
near(norm(triangle.rim),5);
near(norm(triangle.rim.map((x,i)=>x-triangle.center[i])),4);
near(triangle.rim.reduce((sum,x,i)=>sum+x*triangle.normal[i],0),3);
assert.throws(()=>draw('cut(torus(2,.7),.3).linked.radius'),/sphere/);
for(const extra of ['','.range(-6,6)']){
 const tangent=sample('cut(sphere(5),plane(1,70,70,495)).linked'+extra);
 assert.equal(tangent.type,'point');assert.equal(tangent.radius,0);
}
assert.equal(sample('cut(sphere(5),plane(1,70,70,495.00001)).linked.range(-6,6)').type,'empty');
const side=draw('cut(torus(4,1),0).linked.view(0,0)');
const front=side.match(/<path d="([^"]*)" data-mesh="front"/)[1];
assert.ok(front.includes('M0 0L9.28 0')&&!front.includes('M0 0L5.57 0'),'outer equator occludes the inner one');
for(const d of [-5,-3,0,3,5]){
 const o=sample('cut(sphere(5),plane(2,1,2,'+(3*d)+')).linked');
 const [x,y,z]=o.center;
 near(2*x+y+2*z,3*d);
 near(o.radius**2+d*d,25);
 near(o.area,Math.PI*(25-d*d));
}
