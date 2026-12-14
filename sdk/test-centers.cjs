const assert=require('node:assert/strict'),sdk=require('./index.cjs');
const source='A=(0,0);B=(4,0);C=drag(0,3,-2,3,-4,4);triangle(A,B,C);I=incenter(A,B,C);O=circum(A,B,C);circle(O,A);circle(I,foot(I,A,B));move(C,0,-3);view(-6,7,-6,6)';
const at=t=>sdk.sampleDrawing(source,t).observations.points;
const close=(p,q)=>assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])<1e-8);
close(at(0).I,[1,1]);close(at(0).O,[2,1.5]);close(at(.5).I,[1,-1]);
assert.equal(at(.25).O,null);
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=sdk.createRevision(source,{format});
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source);
 if(format==='animated-svg')assert.match(r.artifact,/attributeName="r"/);
}
const tangent='O=(0,0);P=drag(5,0,1,6,-2,2);T=contact(P,O,3,1);U=contact(P,O,3,-1);circle(O,3);segment(P,T);segment(P,U);move(P,1,0)';
const contact=t=>sdk.sampleDrawing(tangent,t).observations.points;
close(contact(0).T,[1.8,2.4]);close(contact(0).U,[1.8,-2.4]);
close(contact(.25).T,[3,0]);assert.equal(contact(.5).T,null);close(contact(1).T,[1.8,2.4]);
const euler=require('node:fs').readFileSync(__dirname+'/examples/verification/euler.dd','utf8').trim();
const frame=sdk.compileSampler(euler);
for(let i=0;i<=144;i++){
 const {A,B,C,O,G,H}=frame(i/144).observations.points;
 close(G,O.map((v,j)=>(2*v+H[j])/3));
 const radii=[A,B,C].map(p=>Math.hypot(p[0]-O[0],p[1]-O[1]));
 assert.ok(Math.max(...radii)-Math.min(...radii)<1e-8);
}
const equal=atSource(euler.replace('2.1,4.5','0,5.196152422706632'));
function atSource(s){return sdk.sampleDrawing(s,0).observations.points}
close(equal.O,equal.G);close(equal.H,equal.G);
const guides='A=(0,0);B=(4,0);C=drag(-2,3,-4,6,1,6);H=altitude(C,A,B).extend;angleBisector(A,B,C);externalBisector(A,B,C);move(C,2,3)';
const guideSpec=sdk.expandDrawing(guides).spec;
const ext=guideSpec.shapes.find(s=>s.dashed);
close(atSource(guides)[ext.points[1]],[0,0]);
close(sdk.sampleDrawing(guides,.5).observations.points[ext.points[1]],[2,0]);
const ray='A=drag(0,0);B=(2,0);P=ray(A,B,1.5,3);segment(A,P);move(A,1,1)';
close(atSource(ray).P,[3,0]);close(sdk.sampleDrawing(ray,.5).observations.points.P,[2.5,-.5]);
const movingCircle='A=drag(0,0,-1,1,-1,1);B=drag(2,0,1,3,-1,1);circle(A,B);move(A,1,0);move(B,1,0)';
const box=sdk.expandDrawing(movingCircle).spec.viewport;
assert.ok(box.x[0]<=-1-Math.sqrt(20)&&box.y[1]>=1+Math.sqrt(20));
assert.match(sdk.sampleDrawing(movingCircle,.5).svg,/<circle [^>]* r="0"/);
const triangle=sdk.compileSampler('A=(0,0);B=(4,0);C=drag(0,3,-2,4,1,4);triangle(A,B,C);I=incenter(A,B,C);circle(I,foot(I,A,B));move(C,3,2)');
for(let i=0;i<=144;i++){
 const {A,B,C,I}=triangle(i/144).observations.points;
 for(const [a,b] of [[A,B],[B,C],[C,A]]){
  const x=b[0]-a[0],y=b[1]-a[1];
  const distance=Math.abs(x*(I[1]-a[1])-y*(I[0]-a[0]))/Math.hypot(x,y);
  assert.ok(Math.abs(distance-I[1])<1e-10);
 }
}
for(const [offset,type] of [[494.99999,'circle'],[495,'point'],[495.00001,'empty'],[495,'point'],[494.99999,'circle']]){
 const cut=sdk.sampleDrawing('cut(sphere(5),plane(1,70,70,'+offset+')).linked.range(-6,6)',0);
 assert.equal(cut.observations.type,type);
}
