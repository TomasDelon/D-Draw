const assert=require('node:assert/strict');
const {sampleDrawing,generateDiagram}=require('./index.cjs');
const src='A=curve3(t,t^2,0,-1,1); B=curve3(t,2,t+2,-1,1); S=ruled(A,B); P=point(S,.5,0); Q=point(S,.5,1); M=point(S,.5,.25); show(S,P,Q,M)';
const objects=sampleDrawing(src,0).observations.geometry.objects;
assert.deepEqual(objects.slice(1).map(p=>p.position),[[.5,.25,0],[.5,2,2.5],[.5,.6875,.625]]);
assert.match(generateDiagram(src,{format:'interactive-svg'}).svg,/<script/);
const sample=source=>sampleDrawing(source,0).observations.geometry.objects;
const cylinder='R=2; A=curve3(R*cos(t),R*sin(t),0); B=curve3(R*cos(t),R*sin(t),3); S=ruled(A,B).v(.5).wireframe; P=point(S,0,.5); show(S,P)';
assert.deepEqual(sample(cylinder)[1].position,[2,0,1.5]);
assert.match(generateDiagram(cylinder,{format:'static-svg'}).svg,/data-mesh="true"/);
for(const bad of [
 'A=curve3(t,0,0,0,1); B=curve3(t,1,0,0,2); S=ruled(A,B); show(S)',
 'A=curve3(t,0,0,1,0); B=curve3(t,1,0,0,1); S=ruled(A,B); show(S)',
 'A=curve3(t,0,0,0,1); B=curve3(t,1,0,0,1); S=ruled(A,B); P=point(S,.5,1.1); show(P)',
 'A=curve3(t,0,0); B=sphere(1); S=ruled(A,B); show(S)',
 'A=curve3(t,0,0); S=ruled(A,curve3(t,1,0)); show(S)'
])assert.throws(()=>sample(bad));
