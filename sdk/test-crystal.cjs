const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'./index.cjs')
const cell='A=dot(1,0,0);B=dot(.25,1,0);C=dot(0,0,1);U=unitCell(A,B,C);O=dot(0,0,0);R=dot(1,0,1);P=dot(.5,.5,.5);Q=dot(.5,.5,0);S=basisSites(U,O,R,P,Q);'
const vacancy=cell+'V=vacancy(S,P);show(U,V)'
const obj=s=>sdk.sampleDrawing('model();'+s,0).observations.objects
const {U,S,V}=obj(vacancy)
assert.equal(U.lines.length,12)
assert.equal(U.volume,1)
assert.equal(S.points.length,11)
assert.equal(S.count,3)
assert.equal(V.count,2)
assert.equal(V.points.length,10)
assert.ok(S.points.some(([x,y,z])=>x===.625&&y===.5&&z===.5))
assert.equal(obj(cell+'V=vacancy(S,R);show(U,V)').V.points.length,3)
assert.throws(()=>obj(vacancy.replace('unitCell(A,B,C)','unitCell(A,B,A)')),/independent/)
assert.throws(()=>obj(vacancy.replace('dot(.5,.5,.5)','dot(1.1,.5,.5)')),/fractional/)
const reaction='t=parameter(.5,0,4);F=plot(1/3+2/3*exp(-1.5*x),0,4);G=plot(2/3-2/3*exp(-1.5*x),0,4);P=at(F,t);Q=at(G,t);show(F,G,P,Q);label(P,A);label(Q,B);handle(P)'
for(let i=0;i<=64;i++){
 const {P,Q}=sdk.sampleDrawing('model();'+reaction,i/64).observations.objects
 const [[t,a]]=P.points,[[u,b]]=Q.points
 assert.equal(t,u)
 assert.ok(Math.abs(a+b-1)<1e-12)
 assert.ok(Math.abs(a-.5*b-Math.exp(-1.5*t))<1e-12)
}
module.exports={crystal:cell+'show(U,S);orbitCamera(28,388,22)',vacancy:vacancy+';orbitCamera(28,388,22)',reaction}
