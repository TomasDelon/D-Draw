const test=require('node:test'),assert=require('node:assert/strict'),sdk=require('./index.cjs')
const objects=s=>sdk.sampleDrawing('model();'+s,0).observations.objects
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-10,x+' vs '+y)
test('first order RC voltage and RL current reach the analytic time constant',()=>{
 for(const h of ['relaxation(1000*.000001,5)','relaxation(.02/20,100/20)']){
  const o=objects('H='+h+';P=stepResponse(H,.001,0);Q=stepResponse(H,.001,10);show(P,Q)')
  near(o.P.points[0][1],5*(1-Math.exp(-1)))
  near(o.Q.points[0][1],5+5*Math.exp(-1))
 }
 assert.throws(()=>objects('H=relaxation(-1,5);show(H)'),/positive/)
})
test('phasor and log magnitude agree with series RC impedance',()=>{
 const o=objects('H=transfer(coeff(1),coeff(1,.001));P=frequency(H,1000);M=bode(P,gain);A=bode(P,phase);show(P,M,A)')
 near(o.P.real,.5);near(o.P.imaginary,-.5)
 near(o.M.points[0][1],-10*Math.log10(2))
 near(o.A.points[0][1],-45)
 assert.throws(()=>objects('H=transfer(coeff(1),coeff(1,0,1));P=frequency(H,1);show(P)'),/pole/)
})
test('feedback signs change closed-loop gain and stability',()=>{
 for(const [sign,expected] of [['negative',2/3],['positive',-2]]){
  const o=objects('H=relaxation(1,2);T=feedback(H,1,'+sign+');P=stepResponse(T,1,0);show(P)')
  near(o.T.dc,expected)
  assert.equal(o.T.stable,sign==='negative')
 }
 assert.throws(()=>objects('H=transfer(coeff(1),coeff(1));T=feedback(H,1,positive);show(T)'),/singular/)
})
const source='u=drag(0,-2,2);H=relaxation(1,1);P=frequency(H,10^u);G=bode(P,gain);A=bode(P,phase);show(P);panel(G);panel(A);handle(G)'
test('one frequency marker updates three reversible panels',()=>{
 const frame=sdk.compileSampler(source)
 for(const t of [0,.125,.25,.375,.5]){
  const o=frame(t).observations.objects
  near(o.P.omega,10**(8*t-2));near(o.G.points[0][1],20*Math.log10(Math.hypot(o.P.real,o.P.imaginary)))
 }
 for(const format of ['static-svg','animated-svg','interactive-svg']){
  const r=sdk.createRevision(source,{format})
  assert.equal(sdk.rebuildRevision(r.manifest).artifact,r.artifact)
 }
})
