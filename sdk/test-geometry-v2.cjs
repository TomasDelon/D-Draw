const assert=require('node:assert/strict');
const {expandDrawing,generateDiagram,createRevision,shareRevision,recoverRevision}=require('./index.cjs');
const {sampleDrawing}=require('./motion.cjs');
const points=(s,t=0)=>sampleDrawing(s,t).observations.points;
const close=(v,n)=>assert.ok(Math.abs(v-n)<1e-8,v+' differs from '+n);
const base='A=(0,0);B=(4,0);C=(1,3);';
assert.deepEqual(points(base+'O=circum(A,B,C);circle(O,A)').O,[2,1]);
assert.deepEqual(points(base+'X=meet(A,C,B,C)').X,[1,3]);
const hit=points('A=(-2,0);B=(2,0);X=intersect(A,3,B,3,1);Y=intersect(A,3,B,3,-1)');
close(hit.X[1],Math.sqrt(5));close(hit.Y[1],-Math.sqrt(5));
const slider='A=(-2,-1);B=(3,2);P=slide(A,B,.25);segment(A,B);move(P,3,2)';
const arc='O=(0,0);P=arc(O,3,0,180);swing(P,180)';
const triangle='A=(0,0);B=(3,0);C=drag(1,2,0,3,1,3);H=ortho(A,B,C);triangle(A,B,C);move(C,2,1);fit()';
for(let i=0;i<=40;i++){
 const t=i/40;
 const {P:[x,y]}=points(slider,t);
 close(5*(y+1),3*(x+2));
 const {P}=points(arc,t);
 close(Math.hypot(...P),3);assert.ok(P[1]>=-1e-8);
 const {C,H}=points(triangle,t);
 close(C[0],H[0]);close(H[1]*C[1],C[0]*(3-C[0]));
}
for(const s of [slider,arc,triangle])for(const format of ['static-svg','interactive-svg','animated-svg']){
 const r=createRevision(s,{format});
 assert.deepEqual(recoverRevision(shareRevision(r.manifest,r.artifact)),r);
}
const edited=base+'edge=segment(A,B);style(edge,secondary);label(C,Peak);hide(B)';
assert.equal(expandDrawing(edited).spec.shapes[0].color,'secondary');
assert.match(generateDiagram(edited,{format:'static-svg'}).svg,/>Peak<\/text>/);
for(const s of [base+'P=slide(A,B,2)',base+'X=meet(A,B,A,B)',base+'H=intersect(A,1,B,1,1)',slider+';lock();lock()',arc.replace('180);','90);'),base+'style(X,primary)',base+'A=segment(A,B)',base+'P=slide(A,B,.4);move(P,1,1)'])
 assert.throws(()=>expandDrawing(s),s);
console.log('PASS geometry v2, motion domains and targeted edits');
const sum='O=(0,0);A=on(O,1,0);B=on(O,1,0).hide;C=sum(A,B);vectors(O,A,C);spin(A);spin(B,2);lock();fit()';
close(points(sum,.25).C[0],-1);close(points(sum,.25).C[1],1);
const plot=expandDrawing('plot(decay,0,4);axes()');
close(plot.spec.traces[0].samples[128][1],Math.exp(-2));
const bezier=expandDrawing('A=(-2,0);B=(0,3);C=(2,0);bezier(A,B,C)');
assert.deepEqual(bezier.spec.traces[0].samples[128],[0,1.5]);
assert.throws(()=>expandDrawing('plot(eval,0,1)'));
assert.deepEqual(points('A=(1,2);B=(-2,-1);M=mid(A,B);N=rotate(A,90,M)').N,[-2,2]);
assert.throws(()=>points('A=drag(1,2);B=(-2,-1);M=mid(A,B);N=rotate(A,90,M)'),/fixed center/);
for(const [d,r] of [[.1,.4],[.7,.4]]){
 const {X}=points('A=(0,0);B=('+d+',0);X=intersect(A,'+r+',B,0.3,1)');
 close(X[0],.4);close(X[1],0);
}
