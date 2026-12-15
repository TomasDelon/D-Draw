const assert=require('node:assert/strict');
const {parse,renderer}=require('./equation.cjs');
const source='R=2; S=torus(R,.7); P=point(S,0,0); Q=point(0,0,0); C=chord(P,Q); show(S,P,Q,C)';
const draw=input=>renderer(parse(input).spec,'dark').render('static-svg');
const models=input=>draw(input).observations.geometry.objects;
const [,,fixed]=models(source);
assert.deepEqual(models(source)[1].position,[2.7,0,0]);
assert.deepEqual(models(source.replace('R=2','R=3')).slice(1),[
 {kind:'point',position:[3.7,0,0]},fixed,{kind:'path',points:[[3.7,0,0],[0,0,0]]}
]);
assert.equal(draw(source).svg,draw(source.replace(/\bS\b/g,'Ring')).svg);
assert.match(draw(source).svg,/<circle/);
assert.throws(()=>draw('S=torus(R,.7); R=Q; Q=R; show(S)'),/Statement 3 .*Cyclic reference.*break/i);
assert.throws(()=>draw('S=torus(Missing,.7); show(S)'),/Statement 1 .*Unknown reference Missing.*define/i);
assert.throws(()=>draw('C=curve3(t,t,t); P=point(C,0,0); show(P)'),/Statement 2 .*Expected a surface/i);
assert.throws(()=>draw('S=sphere(1); P=point(S,0,pi); show(P)'),/Statement 2 .*outside the surface domain/i);
assert.deepEqual(models('A=2; S=surface(A*x); P=point(S,1,1); show(S,P)')[1].position,[1,1,2]);
assert.throws(()=>draw('S=surface(1/x); show(S)'),/Statement 1 \(S\).*Undefined or excessive coordinate/);
assert.deepEqual(draw('S=torus(2,.7).view(0,90).wireframe; P=point(S,0,0); show(S,P)').observations.camera,
 {azimuth:0,elevation:Math.PI/2});
assert.match(draw('S=torus(2,.7).wireframe; show(S)').svg,/data-mesh="true"/);
assert.deepEqual(models('R=cos(0)+sqrt(4); S=sphere(R); P=point(S,0,0); show(P)')[0].position,[3,0,0]);
assert.deepEqual(models('G=curve3(t,t^2,1,-1,2);P=point(G,2);show(G,P)')[1].position,[2,4,1]);
assert.throws(()=>models('G=curve3(t,t^2,1,-1,2);P=point(G,3);show(G,P)'),/outside the curve domain/);
