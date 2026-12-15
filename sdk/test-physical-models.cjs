const test=require('node:test'),assert=require('node:assert/strict'),sdk=require('./index.cjs')
const sample=s=>sdk.sampleDrawing('model();'+s,0).observations.objects
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y)
test('a boost preserves interval and null rays and resolves simultaneity',()=>{
 for(const b of [-.6,0,.8]){
  const {Q,R,T}=sample('A=dot(1,1);B=dot(-1,1);Q=boost(A,'+b+');R=boost(B,'+b+');T=boost(Q,'+(-b)+');show(Q,R,T)')
  near(Q.points[0][0],Q.points[0][1]);near(R.points[0][0],-R.points[0][1])
  near(T.points[0][0],1);near(T.points[0][1],1)
  near(Q.points[0][1]-R.points[0][1],-2*b/Math.sqrt(1-b*b))
 }
 assert.throws(()=>sample('A=dot(0,0);Q=boost(A,1);show(Q)'),/speed/)
})
test('Jones components, signed work and canonical populations',()=>{
 const {L,C,W,R,P,U}=sample('L=polarization(1,1,0);C=polarization(1,1,pi/2);W=pvCycle(1,1,1,3,4,3,4,1);R=pvCycle(1,1,4,1,4,3,1,3);P=boltzmann(0,1,0,0);U=boltzmann(100000000,1,0,0);show(C)')
 for(const [x,y] of L.lines[0])near(x,y)
 for(const [x,y] of C.lines[0])near(Math.hypot(x,y),1)
 assert.ok(W.lines.flat().every(p=>p.length===3))
 sample("W=pvCycle(1,1,1,3,4,3,4,1);show(W)")
 near(W.work,6);near(R.work,-6)
 assert.deepEqual(P.probabilities,[0,.5,.5])
 U.probabilities.forEach(x=>near(x,1/3))
})
test('slab temperature, flux, induction and circulation preserve physical signs',()=>{
 const {S,A,B,F,G}=sample('S=slab(2,100,20,2,2,1,1);A=wireField(1,2);B=wireField(-1,2);F=induction(t^2,-2,2,-1,3);G=induction(t^2,-2,2,1,3);show(A)')
 near(S.flux,40);near(S.power,80);near(S.lines[0][1][1],60)
 near(F.emf,6);near(G.emf,-6)
 for(let i=0;i<A.lines.length;i++)for(let j=0;j<2;j++)near(A.lines[i][1][j]+B.lines[i][1][j],2*A.lines[i][0][j])
 assert.throws(()=>sample('S=slab(1,1,2,0,1);show(S)'),/positive/)
})
