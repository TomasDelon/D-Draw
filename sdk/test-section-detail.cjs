const assert=require('node:assert/strict');
const sdk=require('./index.cjs');
const base='cut(sphere(5),plane(2,1,2,9)).linked.inverse';
const source=base+'.detail(3).measure';
const render=(input,t=0)=>sdk.sampleDrawing(input,t);
const first=render(source);
assert.match(first.svg,/data-detail="3"/);
assert.match(first.svg,/h = 3/);
assert.match(first.svg,/r = 4/);
assert.match(render(source+'.sweep(-3,2)',.5).svg,/h = 0/);
assert.match(render(source+'.sweep(5,2)',1).svg,/r = 0/);
assert.doesNotMatch(render(source+'.sweep(5,2)',1).svg,/data-detail=/);
assert.match(render(source+'.sweep(3.2,2)',1).svg,/r ≈ 3.842/);
assert.doesNotMatch(render(base).svg,/data-detail/);
assert.throws(()=>render(base+'.detail(30)'),/magnification/);
assert.throws(()=>render('cut(torus(2,.7),.38).linked.detail(2)'),/sphere/);
for(const t of [0,.25,.5,.75,1]){
 const a=render(base,t).observations,b=render(source,t).observations;
 assert.equal(a.height,b.height);
 assert.equal(a.radius,b.radius);
}
const custom=render(source+'.view(90,0)');
assert.deepEqual(custom.observations.camera,{azimuth:90,elevation:0});
console.log('PASS linked detail, explicit view, signed measurements and contact');
