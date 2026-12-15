const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'./index.cjs')
const source='model();k=steps(2,0,5,8);C=intervals(0,1,k,0,1/3,2/3,1);P=intervalMeasure(C);N=ordinate(P,k,y,3);show(C);panel(N)'
for(let i=0;i<=10;i++){
 const k=Math.min(i,10-i)
 const {C,P,N}=sdk.sampleDrawing(source,i/10).observations.objects
 assert.equal(C.depth,k)
 assert.equal(C.lines.length,2**(k+1)-1)
 const last=C.lines.slice(-(2**k))
 let length=0,end=-1
 for(const [[a],[b]] of last){
  assert.ok(a>end&&a<b);end=b
  length+=b-a
 }
 assert.equal(end,1)
 assert.ok(Math.abs(length-(2/3)**k)<1e-12)
 assert.deepEqual(P.points[0],[k,length,0])
 assert.equal(N.caption.text,length.toFixed(3))
}
const sample=args=>sdk.sampleDrawing('model();A=intervals('+args+');show(A)',0).observations.objects.A
assert.equal(sample('-1,3,2,0,.25,.5,1').measure,2.25)
assert.throws(()=>sample('0,1,3,0,.6,.4,1'),/ordered/)
assert.throws(()=>sample('0,1,13,0,.1,.9,1'),/4096/)
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=sdk.createRevision(source,{format})
 assert.ok(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).artifact===r.artifact)
}
console.log('Interval measure, six refinement levels, reverse playback and limits passed')
module.exports=source.slice('model();'.length)
