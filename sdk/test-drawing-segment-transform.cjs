const assert=require('node:assert/strict');
const {sampleDrawing}=require('./index.cjs');

const slider='A=(1,2);B=(9,6);P=slide(A,B,.375,.25,.75);segment(A,B);move(P,7,5)';
const points=(source,phase)=>sampleDrawing(source,phase).observations.points;
assert.deepEqual(points(slider,0).P,[4,3.5]);
assert.deepEqual(points(slider,.5).P,[7,5]);
assert.deepEqual(points(slider.replace('.375,.25,.75','.25,.25,.75'),0).P,[3,3]);
assert.deepEqual(points(slider.replace('.375,.25,.75','.75,.25,.75'),0).P,[7,5]);
assert.throws(()=>points(slider.replace('move(P,7,5)','move(P,9,6)'),0),/Drawing line 1.*Motion leaves the segment/);
assert.throws(()=>points(slider.replace('.375,.25,.75','.125,.25,.75'),0),/Drawing line 1.*fraction/);
assert.throws(()=>points(slider.replace('.375,.25,.75','.375,.75,.25'),0),/Drawing line 1.*bounds/);
assert.throws(()=>points(slider.replace('.375,.25,.75','.375,-.25,.75'),0),/Drawing line 1.*bounds/);
assert.throws(()=>points(slider.replace('.375,.25,.75','.375,.25'),0),/Drawing line 1.*expects/);
assert.throws(()=>points(slider.replace('B=(9,6)','B=(1,2)'),0),/Drawing line 1.*nondegenerate segment/);

const relationship=slider+';C=drag(2,1,1,3,0,2);Q=rotate(P,90,C);line(C,Q);move(C,3,2);fit();names()';
assert.deepEqual(points(relationship,0).Q,[-.5,3]);
assert.deepEqual(points(relationship,.5).Q,[0,6]);
assert.deepEqual(points(relationship,1).Q,[-.5,3]);
const derivedCenter=relationship.replace('Q=rotate(P,90,C)','M=mid(A,C);Q=rotate(P,-90,M)');
assert.deepEqual(points(derivedCenter,.5).Q,[5,-3]);
console.log('PASS bounded segment sampling, domain validation, and rotation about moving and derived centers');

assert.deepEqual(points(relationship.replace('rotate(P,90,C)','scale(P,2,C)'),.5).Q,[11,8]);
