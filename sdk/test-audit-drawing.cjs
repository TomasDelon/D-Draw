'use strict'
const assert = require('node:assert/strict')
const { auditDrawing } = require('./audit-drawing.cjs')
const source = 'A=(0,0);B=(1,1);segment(A,B)'
const result = auditDrawing(source)
assert.equal(result.metrics.sampled, 5)
assert.deepEqual(auditDrawing(source), result)
assert.ok(auditDrawing('fn((sin(x)/x)^2,-10,10)', { phases: [0] }).warnings.some(w => w.code === 'geometry-gaps'))
assert.ok(auditDrawing('not a drawing', { phases: [0] }).warnings.some(w => w.code === 'sample-failed'))
assert.throws(() => auditDrawing(source, { phases: [NaN] }), TypeError)
assert.ok(auditDrawing(source, { phases: [.5], loop: true }).warnings.some(w => w.code === 'seam-unchecked'))
console.log('audit-drawing tests passed')
