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
{
 const sdk=require('./index.cjs')
 const audit=input=>sdk.auditDrawing(input,{phases:[0]})
 for(const [h,state] of [[1,'multiple'],[2,'tangent'],[3,'empty']]){
  const source='model();S=sphere(2);A=dot(-4,'+h+',0);B=dot(4,'+h+',0);L=line(A,B);I=intersect(S,L);show(I,L)'
  assert.deepEqual(audit(source).validity,[{phase:0,id:'I',state}])
 }
 const piercing='model();P=plane(z=0);A=dot(0,0,-1);B=dot(0,0,1);L=line(A,B);I=intersect(P,L);show(P,I)'
 assert.ok(!audit(piercing).validity.some(v=>v.state==='tangent'))
 const missed=audit('implicit((x-.013)^2+(y-.017)^2,.000001,1)')
 assert.deepEqual(missed.validity,[{phase:0,state:'uncertain'}])
 assert.ok(missed.warnings.some(w=>w.code==='uncertain-topology'))
 assert.equal(audit('implicit(x^2+y^2,-1,1)').validity[0].state,'no traces')
 assert.equal(audit('cut(sphere(2),2).linked').validity[0].state,'tangent')
}
console.log('audit-drawing tests passed')
