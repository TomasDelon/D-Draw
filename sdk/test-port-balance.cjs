const assert=require('node:assert/strict')
const sdk=require(process.env.DDRAW_SDK||'./index.cjs')
const sample=(s,t=0)=>sdk.sampleDrawing('model();'+s,t).observations.objects
const flow='u=parameter(3,2,5);A=dot(-4,-1);B=dot(-2,1);C=dot(u,-1);D=dot(u+2,1);E=dot(8,-1);F=dot(10,1);X=controlVolume(A,B);Y=controlVolume(C,D);Z=controlVolume(E,F);P=port(X,right,.5,material,out);Q=port(Y,left,.5,material,in);R=port(Y,right,.5,material,out);S=port(Z,left,.5,material,in);T=port(Y,top,.5,control,out);U=port(X,top,.5,control,in);I=linkPorts(P,Q,5);J=linkPorts(R,S,3);K=linkPorts(T,U);M=budget(Y,material,1,.5,I,J);V=dot(u-1,-2.4);W=leader(Q,V,m);show(X,Y,Z,I,J,K,W,C);handle(C)'
for(let i=0;i<=24;i++){
 const {Y,Q,I,K,M,W}=sample(flow,i/24)
 assert.deepEqual(I.lines[0][1],Q.points[0])
 assert.deepEqual(W.lines[0][1],Q.points[0])
 assert.equal(Y.volumeBox[0],Q.points[0][0])
 assert.equal(K.portType,'control')
 assert.equal(M.unit,'kg/s')
 assert.equal(M.accumulation,2.5)
}
const energy=flow.replaceAll('material','energy')
assert.equal(sample(energy).M.unit,'W')
assert.equal(sample(energy.replace('1,.5,I,J','1,3,I,J')).M.accumulation,0)
assert.throws(()=>sample(flow.replace('Q=port(Y,left,.5,material','Q=port(Y,left,.5,control')),/compatible/)
assert.throws(()=>sample(flow.replace('1,.5,I,J','1,.5,I,J,J')),/duplicate/i)
assert.throws(()=>sample(flow.replace('1,.5,I,J','1,.5,K')),/material/)
module.exports={flow}
const pipeline='A=dot(-4,-1);B=dot(-2,1);C=dot(2,-1);D=dot(4,1);X=controlVolume(A,B);Y=controlVolume(C,D);P=port(X,right,.5,data,out);Q=port(Y,left,.5,data,in);I=port(Y,top,.5,execution,out);J=port(X,top,.5,execution,in);S=shape(3,4);T=reshape(S,2,6);L=linkPorts(P,Q,S,T);K=linkPorts(I,J);show(X,Y,L,K)'
const {L}=sample(pipeline)
assert.deepEqual(L.shapes,[[3,4],[2,6]])
assert.throws(()=>sample(pipeline.replace('2,6','2,5')),/element count/)
assert.throws(()=>sample(pipeline.replace('execution,in','data,in')),/compatible/)
const svg=sdk.generateDiagram('model();'+pipeline,{format:'static-svg'}).svg
assert.match(svg,/<path data-object="K"[^>]+stroke-dasharray=/)
assert.doesNotMatch(svg,/<path data-object="L"[^>]+stroke-dasharray=/)
assert.match(svg,/3×4 → 2×6/)
module.exports.pipeline=pipeline
