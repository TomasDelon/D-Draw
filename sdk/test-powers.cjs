const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
for(const [expr,result] of [['-2^2',-4],['(-2)^2',4],['2^-2',.25],['2^3^2',512]]){
 assert.equal(sdk.calculus(expr,[-1,1]).evaluate(0),result)
}
for(const prefix of ['A=drag(0,0);move(A,1,1)','space();A=(1,1,1);B=(0,0,0);segment(A,B)']){
 const source=prefix+';symbol(A,x_1^2/y^-3)'
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const r=sdk.createRevision(source,{format})
  sdk.rebuildRevision(r.manifest)
  assert.ok(r.artifact.includes('>2<')&&r.artifact.includes('>−3<'))
  assert.ok(!r.artifact.includes('paint-order="stroke"'))
 }
}
