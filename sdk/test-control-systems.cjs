const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'./index.cjs')
const obj=s=>sdk.sampleDrawing('model();'+s,0).observations.objects
const feedback='H=relaxation(1,2);T=feedback(H,1,negative);D=loopDiagram(T);K=loopGain(T);P=poles(T);show(D,K)'
for(const sign of ['negative','positive']){
 const {D,T,P}=obj(feedback.replace('negative',sign))
 assert.equal(D.sign,sign)
 assert.equal(T.stable,sign==='negative')
 assert.equal(P.points[0][0],sign==='negative'?-3:1)
 assert.equal(D.lines.some(line=>line.every(([x])=>x===.06)),sign==='positive')
 assert.deepEqual(D.lines.find(line=>line[0][0]===-.05),[[-.05,-.2,0],[.17,-.2,0]])
}
assert.throws(()=>obj('H=transfer(coeff(1),coeff(1));T=feedback(H,1,positive);D=loopDiagram(T);show(D)'),/singular/)
module.exports={feedback}
const state='M=linearSystem(-.4,-2,2,-.4);P=dot(1,0);R=stateFlow(M,P,8);Z=poles(M);A=dot(-2,0);B=dot(2,0);C=dot(0,-2.5);D=dot(0,2.5);U=vector(A,B);V=vector(C,D);show(R,P);panel(U,V,Z)'
for(const rate of [-.4,0,.4]){
 const {M,R,Z}=obj(state.replaceAll('-.4',String(rate)))
 assert.equal(M.stable,rate<0)
 assert.equal(Z.points.length,2)
 for(const [x,y] of Z.points)assert.ok(Math.abs(x-rate)+Math.abs(Math.abs(y)-2)<1e-12)
 const line=R.lines[0]
 for(let i=0;i<line.length;i++){
  const t=8*i/(line.length-1)
  assert.ok(Math.hypot(line[i][0]-Math.exp(rate*t)*Math.cos(2*t),line[i][1]-Math.exp(rate*t)*Math.sin(2*t))<1e-10)
 }
}
const jordan=obj(state.replace('-.4,-2,2,-.4','-1,1,0,-1').replace('dot(1,0)','dot(0,1)'))
assert.ok(Math.abs(jordan.R.lines[0].at(-1)[0]-8*Math.exp(-8))<1e-11)
module.exports.state=state
const alias='X=sampleTone(7,10,20);F=plot(cos(2*pi*7*x),0,2);G=plot(cos(2*pi*3*x),0,2);show(F,G,X)'
for(const f of [-7,3,7,10,13]){
 const {X}=obj(alias.replace('Tone(7','Tone('+f))
 assert.equal(X.alias,f-10*Math.floor((f+5)/10))
 for(const [x,y] of X.points)assert.ok(Math.abs(y-Math.cos(2*Math.PI*X.alias*x))<1e-12)
}
const filter='X=samples(1,0,0,0,0);H=samples(.25,.5,.25);Y=fir(X,H);show(X);panel(Y)'
assert.deepEqual(obj(filter).Y.values,[.25,.5,.25,0,0,0,0])
assert.deepEqual(obj(filter.replace('1,0,0,0,0','1,1,1,1,1')).Y.values,[.25,.75,1,1,1,.75,.25])
assert.throws(()=>obj(alias.replace('7,10','7,0')),/sample rate/)
Object.assign(module.exports,{alias,filter})
const decay=obj(state.replace('-.4,-2,2,-.4','-1,0,0,-10').replace('dot(1,0)','dot(0,1)'))
assert.ok(Math.abs(decay.R.lines[0].at(-1)[1]/Math.exp(-80)-1)<1e-10)
