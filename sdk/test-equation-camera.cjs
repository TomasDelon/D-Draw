const assert=require('node:assert/strict');
const {generateDiagram,sampleDrawing}=require(process.env.DDRAW_SDK||'./index.cjs');
const render=s=>generateDiagram(s,{format:'static-svg'}).svg;
const ortho=render('surface(0,-1,1).view(0,0).shaded');
const perspective=render('surface(0,-1,1).view(0,0).perspective(3,.1).shaded');
assert.notEqual(perspective,ortho);
assert.doesNotMatch(perspective,/NaN|Infinity/);
assert.notEqual(render('surface(0,-1,1).shaded.light(0,0,1,.2,.8)'),render('surface(0,-1,1).shaded.light(0,0,-1,.2,.8)'));
assert.throws(()=>sampleDrawing('sphere(1).perspective(0,.1)',0));
assert.throws(()=>sampleDrawing('sphere(1).light(0,0,0,.2,.8)',0));
console.log('equation camera and lighting passed');
const fills=s=>[...render(s).matchAll(/<path[^>]*data-material="shaded"[^>]*>/g)].map(m=>m[0].match(/fill="([^"]+)"/)?.[1]);
assert.notDeepEqual(fills('surface(0,-1,1).shaded.light(0,0,1,.2,.8)'),fills('surface(0,-1,1).shaded.light(0,0,-1,.2,.8)'));
assert.equal(render('surface(x*y).perspective(3,.1).view(10,20)'),render('surface(x*y).view(10,20).perspective(3,.1)'));
const clipped=render('S=surface(0,-1,1).view(0,0).perspective(.5,.1).wireframe; P=point(1,0,0); Q=point(-1,0,0); show(S,P,Q)');
assert.equal((clipped.match(/<circle\b/g)||[]).length,1);
assert.doesNotMatch(clipped,/NaN|Infinity/);
for(const bad of ['sphere(1).perspective(1,1)','sphere(1).perspective(2,-1)','sphere(1).light(1,0,0,2,0)','sphere(1).perspective(2,.1).perspective(3,.1)'])assert.throws(()=>render(bad));
const through='curve3(t,t/4,0,-1,1).perspective(.5,.1).view(0,0)';
assert.equal(sampleDrawing(through,.5).observations.points[0],null);
assert.ok(sampleDrawing(through,0).observations.points[0]);
assert.match(generateDiagram(through,{format:'animated-svg'}).svg,/attributeName="visibility"/);

// Two world-space parallels at z = ±1. The camera looks along x.
// Their screen separation is constant in orthographic projection and
// proportional to 1 / (4√3 - x) at four scene radii. Each endpoint has norm √3.
for(const projection of ['','.perspective(4,.2)']){
 const source='A=curve3(t,t,-1,-1,1).view(0,0)'+projection+';B=curve3(t,t,1,-1,1);show(A,B)';
 const separation=phase=>{
  const [a,b]=sampleDrawing(source,phase).observations.points;
  assert.equal(a[0],b[0]);
  return a[1]-b[1];
 };
 const far=separation(0),near=separation(.5);
 assert.ok(far>0);
 assert.ok(Math.abs(near/far-(projection?(4*Math.sqrt(3)+1)/(4*Math.sqrt(3)-1):1))<.0001);
 assert.equal(separation(1),far);
}
console.log('Parallel projection, perspective convergence and near-plane trace clipping passed');
