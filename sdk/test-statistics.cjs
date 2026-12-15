const test=require('node:test'),assert=require('node:assert/strict')
const sample=s=>require('./index.cjs').sampleDrawing('model();'+s,0).observations.objects
test('finite outcomes and reproducible sample means of their indices',()=>{
 const source='P=counts(1,2,1);M=sampleMeans(P,4,512,37);show(M)'
 const {M,P}=sample(source)
 assert.deepEqual(P.mass,[.25,.5,.25])
 assert.equal(P.total,4)
 assert.equal(M.counts.reduce((x,y)=>x+y),512)
 assert.deepEqual(sample(source).M,M)
 assert.notDeepEqual(sample(source.replace('37','38')).M.counts,M.counts)
 assert.ok(Math.abs(M.mean-1)<.05)
 assert.throws(()=>sample('P=counts(0,0);show(P)'),/positive/)
})
test('walk ensemble prefixes are unaffected by early stops in other paths',()=>{
 const {W,V}=sample('W=walks(7,40,6,3);V=walks(7,40,6,20);show(W)')
 assert.ok(W.lines.some(l=>l.length<41))
 for(const [j,l] of W.lines.entries()){
  assert.deepEqual(l,V.lines[j].slice(0,l.length))
  assert.ok(l.slice(0,-1).every(p=>Math.abs(p[1])<3))
  if(l.length<41)assert.equal(Math.abs(l.at(-1)[1]),3)
  let state=W.seeds[j]
  for(let i=1;i<l.length;i++){
   state=(1664525*state+1013904223)%4294967296
   assert.equal(l[i][1]-l[i-1][1],state<2147483648?-1:1)
  }
 }
})
test('covariance axes are orthogonal with the correct lengths and fit residuals track edits',()=>{
 for(const y of [2,3]){
  const {F,C}=sample('A=sites(-1,-1,0,0,1,'+y+');F=leastSquares(A);C=covariance(A);show(A,F,C)')
  assert.equal(F.slope,(1+y)/2)
  assert.ok(Math.abs(F.residuals.reduce((x,y)=>x+y))<1e-12)
  assert.deepEqual(F.lines.slice(1).map(l=>l[0][1]-l[1][1]),F.residuals)
  for(const [i,[p,q]] of C.lines.entries()){
   const [u,v]=[q[0]-p[0],q[1]-p[1]]
   assert.ok(Math.abs(u*u+v*v-4*C.variances[i])<1e-10)
   assert.ok(Math.abs(C.matrix[0][0]*u+C.matrix[0][1]*v-C.variances[i]*u)<1e-10)
  }
 }
 assert.throws(()=>sample('A=sites(1,2,1,3,1,4);F=leastSquares(A);show(F)'),/variance/)
})
test('a mixed law shares atoms, right-continuous CDF, shaded mass and inverse',()=>{
 const s='u=parameter(.5,.5,.9);L=law(0,2,1,.4);F=cdf(L);P=probability(L,.5,1);Q=quantile(L,u);R=quantile(L,.85);show(P,L);panel(F,Q,R)'
 const {L,F,P,Q,R}=sample(s)
 assert.deepEqual(F.points,[[1,.3,0],[1,.7,0]])
 assert.deepEqual(Q.points,[[1,.5,0]])
 assert.ok(Math.abs(R.points[0][0]-1.5)<1e-12)
 assert.ok(Math.abs(P.value-.55)<1e-12)
 assert.ok(Math.abs(P.value-P.atomic-.15)<1e-12)
 assert.equal(L.density,.3)
 const {D,T}=sample('L=law(0,3,1,.25,2,.75);D=cdf(L);T=quantile(L,.25);show(D,T)')
 assert.equal(T.points[0][0],1)
 assert.equal(D.points.length,4)
 assert.throws(()=>sample('L=law(0,2,1,1.1);show(L)'),/mass/)
 for(const format of ['static-svg','animated-svg','interactive-svg']){
  const svg=require('./index.cjs').createRevision('model();'+s,{format}).artifact
  assert.match(svg,/data-endpoint="open"/)
 }
})
test('normal intervals distinguish a mean, future observation and posterior',()=>{
 const {C,P,B}=sample('C=confidence(2,1,4,1.96);P=prediction(2,1,4,1.96);B=credible(2,1,4,1.96,0,1);show(C,P,B)')
 assert.equal(C.lower,1.02)
 assert.ok(Math.abs(P.upper-2-1.96*Math.sqrt(1.25))<1e-12)
 assert.equal(B.center,1.6)
 assert.equal(B.kind,'credible')
 assert.throws(()=>sample('B=credible(2,1,4,1.96);show(B)'),/expects/)
})
