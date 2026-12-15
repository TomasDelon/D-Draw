const assert=require('node:assert/strict'),test=require('node:test');
const {rebuildRevision,sampleDrawing,generateDiagram}=require('../sdk');
const read=(s,t=0)=>sampleDrawing(s,t).observations;
test('historical profile changes retain strict identity',()=>{
 for(const old of require('./fixtures/geometry-a-profile.json'))assert.equal(rebuildRevision(old).manifest.revisionId,old.revisionId);
});
test('an even pole stops integration',()=>{
 const o=read('flow(1,.000001/(x-.125)^2,0,0,2,1,1)',1);
 assert.equal(o.forwardStop,'singularity');assert.ok(o.x<.125);
});
test('a hole inside a sampling interval separates both curves and fills',()=>{
 const f='(x-.0123)^2/(x-.0123)^2';
 const o=read('fn('+f+')');
 assert.equal(o.branches,2);assert.ok(Math.abs(o.holes[0].x-.0123)<1e-8);
 assert.equal(read('region(between,'+f+',0,-1,1,-1,1,2)').undefinedIntervals,1);
});
test('sub-cell circle differs from a verified empty contour',()=>{
 assert.ok(read('implicit((x-.013)^2+(y-.017)^2,.000001,1)').topologyUncertain);
 assert.equal(read('implicit(x^2+y^2,-1,1)').topologyUncertain,false);
});
test('contact in an implicit sphere yields one isolated point in both views',()=>{
 const s='level3(x^2+y^2+z^2,1,1.5,0,1)',o=read(s,.5);
 assert.equal(o.height,1);assert.equal(o.retained,false);assert.equal(o.closedComponents,0);
 assert.equal(o.isolatedPoints.length,1);assert.ok(Math.hypot(...o.isolatedPoints[0])<1e-8);
});
test('an open continuation holds its last sheet',()=>{
 const svg=generateDiagram('complexMap(sqrt,1,0,1,pi,continuation).once()',{format:'animated-svg'}).svg;
 assert.doesNotMatch(svg,/indefinite/);assert.match(svg,/fill="freeze"/);
});
test('staged series retains an informative still and a fundamental-only start',()=>{
 const s='waves(1,1,odd(5))';
 assert.equal(generateDiagram(s,{format:'static-svg'}).svg,sampleDrawing(s,.8).svg);
 assert.equal(read(s,0).spectrumVisible,false);
});
