// Initial and edited sources from the Terra Low exercise. Expand literal single edits.
const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'../sdk')
const trials=[
 ['u=drag(2,0,8);A=dot(0,0);B=dot(8,0);C=dot(u,3);T=truss(pin(A),roller(B),bar(A,C),bar(B,C),bar(A,B),load(C,0,-12));F=reaction(T,A,.2);G=reaction(T,B,.2);Q=reading(T,A,vertical,u);show(T,F,G,C);handle(C);panel(Q)','dot(u,3)','dot(u,5)','interactive-svg'],
 ['graph();layer(A);layer(B);layer(C);initial(A);final(B,C);A->B("ε");B->A("ε");B->C("x");C->C("y");alphabet("xy");nfa("xyy")','xyy','xyx','animated-svg'],
 ['molecule();ring(C1,C2,C3,C4,C5,C6);fuse(C2,C3,C7,C8,C9,C10);isotope(C5,13);skeletal()','C5,13','C6,13','static-svg']
]
for(const [i,[first,from,to,format]] of trials.entries())for(const edit of [false,true]){
 const source=edit?first.replace(from,to):first
 const r=sdk.createRevision(source,{format})
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,source)
 const sample=sdk.compileSampler(source)
 const o=sample(1).observations
 if(i===0)for(let j=0;j<=16;j++){
  const {objects:m}=sample(j/32).observations
  assert.ok(Math.abs(m.Q.points[0][1]-(12-.75*j))<1e-8)
  assert.equal(m.C.points[0][1],edit?5:3)
 }else if(i===1){
  assert.deepEqual(sample(0).observations.activeStates,['A','B'])
  assert.deepEqual(o.activeStates,edit?[]:['C'])
  assert.equal(o.walk.accepted,!edit)
 }else{
  assert.equal(o.bonds.length,11)
  assert.equal(o.sites.length,10)
  assert.equal(o.sites.find(p=>p.massNumber===13).id,edit?'C6':'C5')
 }
}
console.log('Terra Low: three originals and three edits compiled, recovered and passed sampled invariants')
