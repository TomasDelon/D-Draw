const assert = require('node:assert/strict');
const { sampleDrawing } = require('../sdk');

// A removable hole away from sampling nodes must split a sign-changing fill.
// Signed and unsigned integrals have different analytic answers.
const f = 'x*(x-.0123)^2/(x-.0123)^2';
const o = sampleDrawing(`region(between,${f},0,-1,1,-2,2,2)`, 0).observations;
assert.equal(o.intervals, 2);
assert.equal(o.undefinedIntervals, 1);
assert.ok(Math.abs(o.signedArea) < .001, `signed area ${o.signedArea}`);
assert.ok(Math.abs(o.area - 1) < .001, `unsigned area ${o.area}`);
console.log('PASS split sign-changing region: signed area 0, unsigned area 1');
