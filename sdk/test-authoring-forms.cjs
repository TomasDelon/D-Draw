const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
for(const [a,b] of [
 ['tangent([0,0,.5],1);axes();read(x,slope)','tangent([0,0,.5],1);read(x,slope)'],
 ['secant(cos,-1,1);axes()','secant(cos,-1,1)'],
 ['pendulum(40).details();','pendulum(40).details()'],
 ['waves(1,staged,term(1,1,0)).details();','waves(1,1,term(1,1,0)).details()'],
 ['A=drag(0,0);B=(1,0);segment(A,B);B.hide','A=drag(0,0);B=(1,0);segment(A,B);hide(B)']
]){
 const render=s=>sdk.generateDiagram(s,{format:'interactive-svg'}).svg
 assert.ok(render(a)===render(b),a)
 const rev=sdk.createRevision(a,{format:'interactive-svg'})
 assert.equal(sdk.rebuildRevision(rev.manifest).manifest.source.input,a)
}
assert.throws(()=>sdk.generateDiagram('tangent(sin,1);read(1,slope)'),/read\(x,slope\)/)
