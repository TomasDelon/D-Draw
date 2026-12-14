const assert=require('node:assert/strict');
const {generateDiagram,sampleDrawing,createRevision,shareRevision,recoverRevision}=require('./index.cjs');
const draw=(s,format='static-svg')=>generateDiagram(s,{theme:'dark',format}).svg;
const wave='surface(sin(x)*cos(y),-pi,pi)';
const svg=draw(wave);
assert.match(svg,/data-material="shaded"/);
assert.doesNotMatch(svg,/<script|<text|NaN|Infinity|<foreignObject/);
assert.notEqual(svg,draw(wave.replace('sin(x)','sin(2*x)')));
assert.notEqual(svg,draw(wave+'.view(25,-50)'));
const torus='torus(2,.7).u(0).v(pi/2)';
assert.match(draw(torus),/data-material="translucent"/);
assert.equal(sampleDrawing(torus,.5).observations.points.length,2);
assert.equal(draw('surface(-x^2+y^2)'),draw('surface(y*y-x*x)'));
assert.equal(draw('surface(x*y).wireframe.view(15,30)'),draw('surface(x*y).view(15,30).wireframe'));
for(const input of [torus,'sphere(2).v(.3)','curve3(cos(t),sin(t),t/5,0,6*pi)',
 'surface(cosh(v)*cos(u),cosh(v)*sin(u),v,0,2*pi,-1,1)',wave]){
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const r=createRevision(input,{theme:'dark',format});
  assert.equal(recoverRevision(shareRevision(r.manifest,r.artifact)).manifest.source.input,input);
  assert.doesNotMatch(r.artifact,/NaN|Infinity|<foreignObject|<button/);
  if(format==='animated-svg')assert.match(r.artifact,/<animateTransform/);
  if(format!=='interactive-svg')assert.doesNotMatch(r.artifact,/<script/);
 }
 assert.notDeepEqual(sampleDrawing(input,0).observations.points,sampleDrawing(input,.3).observations.points);
}
for(const input of ['surface(process.exit())','surface(x+y).foo','surface(z)','sphere(0)','torus(1,2)',
 'surface(sqrt(x))','surface(1/x)','curve3(0,0,0)','surface(x,3,-3)','sphere(1).v(pi)','surface(x).view(1,2).view(1,2)',
 'surface(x).wireframe.shaded','surface((x)','surface(x))','surface(x).view(,0)','surface(x).u(100)']){
 assert.throws(()=>draw(input),input);
}
