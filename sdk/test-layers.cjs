const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const curve='sweep3(.5,2,3);P=(0,1/sqrt(t),0);mark(P);path(cos(u),sin(u)/sqrt(t),0,0,2*pi);field(2*x,2*t*y,-1,1,-1,1,7,7)'
const band='sweep3(0,1,3);P=(1,t,0);mark(P);band(u^2,t,0,1)'
for(const input of [curve,band]){
 const sample=sdk.compileSampler(input)
 for(let i=0;i<=72;i++){
  const {layers,t}=sample(i/72).observations
  if(input===curve){
   for(const [x,y] of layers[0])assert.ok(Math.abs(x*x+t*y*y-1)<1e-8)
   for(const [[x,y],[a,b]] of layers[1])assert.ok(Math.abs((x+a)*(b-y)-t*(y+b)*(a-x))<1e-7)
  }else for(const [x,y,z] of layers[0])assert.ok(Math.abs(y-x*x)<1e-8||y===t)
 }
 for(const format of ['static-svg','interactive-svg','animated-svg'])sdk.rebuildRevision(sdk.createRevision(input,{format}).manifest)
}
assert.throws(()=>sdk.sampleDrawing(curve.replace('cos(u)','1/(u-.123)'),0),/discontinuity/)
