const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const surface='surface(x*y,-2,2).normal(1,.5,1.5).wireframe'
const tube='curve3(cos(t),sin(t),.1*sin(3*t)).tube(.12,.05)'
for(const input of [surface,tube,tube+'.perspective(4,.2).light(1,2,3,.25,.5)']){
 const rev=sdk.createRevision(input,{format:'interactive-svg'})
 sdk.rebuildRevision(rev.manifest)
 assert.doesNotMatch(rev.artifact,/NaN|Infinity,Infinity/)
}
const g=sdk.sampleDrawing(surface,0).observations.geometry
const {origin,end}=g.normals[0]
assert.deepEqual(origin,[1,.5,.5])
for(let i=0;i<3;i++)assert.ok(Math.abs((end[i]-origin[i])-[-.5,-1,1][i])<1e-8)
for(const src of ['surface(x*y).normal(3,0,1)','curve3(t,t,t).tube(1,0)','sphere(1).normal(0,pi/2,1)'])assert.throws(()=>sdk.sampleDrawing(src,0))
;(async()=>{
 const {addEquationTube}=await import('../engine/src/equation-tube.js')
 const mesh={faces:[],addSurface(fn){this.at=fn;this.faces.push(1)}}
 const curve=t=>[Math.cos(t),Math.sin(t),.1*Math.sin(3*t)]
 addEquationTube(mesh,curve,[0,2*Math.PI],.12,.05)
 for(let i=0;i<=240;i++){
  const p=curve(i*Math.PI/120)
  for(const [a,r] of [[0,.12],[Math.PI/2,.05]]){
   const q=mesh.at(i,a)
   assert.ok(Math.abs(Math.hypot(...q.map((v,k)=>v-p[k]))-r)<1e-9)
   if(i===240)assert.ok(Math.hypot(...q.map((x,k)=>x-mesh.at(0,a)[k]))<1e-9)
  }
 }
})().catch(e=>{console.error(e);process.exitCode=1})

const implicit='surface(implicit,x^2+y^2+z^2,1,1.5,0,1).details()'
const canonical=implicit.replace('surface(implicit,','level3(')
for(const input of [implicit,implicit.replace('1.5,0,1','2,0,.7')]){
 const sample=sdk.compileSampler(input),direct=sdk.compileSampler(input.replace('surface(implicit,','level3('))
 for(const phase of [0,.25,.5,1])assert.deepEqual(sample(phase).observations,direct(phase).observations)
}
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=sdk.createRevision(implicit,{format})
 assert.equal(r.artifact,sdk.createRevision(canonical,{format}).artifact)
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,implicit)
}
