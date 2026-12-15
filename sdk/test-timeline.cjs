const assert=require('node:assert/strict')
const sdk=require('./index.cjs')
const format='animated-svg'
for(const [input,meaning] of [
 ['molecule();C(0,0);H(1,0);bond(C,H)','selection'],
 ['graph();layer(A);initial(A);final(A);A->A("x");run("x")','execution'],
 ['pendulum(40,1,0,4,.04,9.81,1)','simulation'],
 ['O=(0,0);P=on(O,3,0);circle(O,3);vector(O,P);spin(P);time(5)','construction']
]){
 const r=sdk.generateDiagram(input,{format})
 assert.deepEqual(r.timeline,{meaning,clock:'playback'})
 const rev=sdk.createRevision(input,{format})
 assert.equal(rev.artifact,r.svg)
 assert.deepEqual(sdk.rebuildRevision(rev.manifest).timeline,r.timeline)
 assert.equal(sdk.generateDiagram(input,{format:'static-svg'}).timeline,undefined)
}
