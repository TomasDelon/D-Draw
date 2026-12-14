const assert=require('node:assert/strict');
const {sampleDrawing,generateDiagram}=require('./index.cjs');
const study='fn(sin(x),-4,4).tangent(0).taylor(3)';
const a=sampleDrawing(study,0).observations;
assert.ok(Math.abs(a.slope-1)<1e-8);
assert.ok(Math.abs(a.coefficients[3]+1/6)<1e-6);
const value=s=>sampleDrawing(s,0).observations;
assert.equal(value('fn(1/(x-.0123))').branches,2);
assert.equal(value('fn((x^2-1)/(x-1),-5,5)').holes.length,1);
const quadraticHole=value('fn(.1*(x*x-.0246*x+.00015129)/(x*x-.0246*x+.00015129),-1,1)');
assert.equal(quadraticHole.branches,2);
assert.ok(Math.abs(quadraticHole.holes[0].x-.0123)<1e-7);
assert.equal(value('fn(.1/(x*x+.000001),-1,1)').holes.length,0);
assert.equal(value('fn(sqrt(x))').branches,1);
assert.ok(Math.abs(value('fn(x^3).tangent(.5)').slope-.75)<1e-8);
assert.throws(()=>value('fn(eval(x))'),/Unknown/);
assert.throws(()=>value('fn(x).color(ocean)'),/color/);
const {createRevision,shareRevision,recoverRevision}=require('./index.cjs');
for(const theme of ['dark','light']){
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const source=study+'.symbols()',r=createRevision(source,{theme,format});
  assert.equal(recoverRevision(shareRevision(r.manifest,r.artifact)).manifest.source.input,source);
  if(format!=='interactive-svg')assert.doesNotMatch(r.artifact,/<script/);
  if(format==='animated-svg')assert.match(r.artifact,/<animate/);
 }
 const draw=(s,profile)=>generateDiagram(s,{theme,profile,format:'static-svg'});
 assert.doesNotMatch(draw(study).svg,/<text/);
 assert.equal(draw(study).svg.replaceAll(theme==='dark'?'#82b7e5':'#346ea5','curve'),draw(study+'.color(purple)').svg.replaceAll(theme==='dark'?'#b8a0e3':'#7959a1','curve'));
 assert.throws(()=>draw(study,{geometry:{fake:1}}),/Unknown setting/);
 for(const s of ['sphere(1)','cut(sphere(1),.2).linked',study,'A=(0,0);B=(1,2);segment(A,B)']){
  const profile={geometry:{strokeScale:1.25}},out=draw(s,profile);
  assert.ok(out.svg!==draw(s).svg,s+' profile');
 }
}
for(const s of ['pendulum(45)','linearMap(1,0,0,cos(2*pi*t))','complexMap(square)','optics(1.5,1,25,60)','implicit(x*y,0,1.5,.2)','frenet(cos(t),sin(t),t,0,2*pi,0)']){
 const plain=sampleDrawing(s,0).svg;
 assert.doesNotMatch(plain,/<text|foreignObject|<button/);
}
for(const limit of [3,5]){
 const sample=require('./index.cjs').compileSampler('fn(x^2,-'+limit+','+limit+').tangent(2)');
 for(let i=0;i<=48;i++){
  const o=sample(i/48).observations;
  assert.ok(Math.abs(o.slope-2*o.x)<1e-8,'requested quadratic tangent must remain visible');
 }
}
