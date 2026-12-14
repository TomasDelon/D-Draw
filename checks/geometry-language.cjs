// Run with the existing external benchmark tokenizer on NODE_PATH.
const assert=require('node:assert/strict');
const {getEncoding}=require('js-tiktoken');
const {generateDiagram,sampleDrawing}=require('../sdk');
const enc=getEncoding('o200k_base');
const tokens=s=>enc.encode(s).length;
const guide='Write the geometry in one expression. Append .linked for the section view.';
const cases=[
 ['cut(sphere(5),plane(2,1,2,9)).linked','S=sphere(5);H=plane(2,1,2,9);cut(S,H).linked','9','12'],
 ['cut(torus(2,.7),.3).linked','T=torus(2,.7);h=.3;cut(T,h).linked','.3','-.45'],
 ['curve3(cos(2*t),sin(3*t),t/4)','a=2;C=curve3(cos(a*t),sin(3*t),t/4);show(C)','2','4']
];
const draw=s=>generateDiagram(s,{theme:'dark',format:'static-svg'}).svg.replace(/<title>.*?<\/title>/,'');
for(const [a,b,x,y] of cases){
 assert.equal(a.split(x).length,2);
 assert.equal(b.split(x).length,2);
 assert.ok(draw(a)===draw(b),a);
 assert.ok(draw(a.replace(x,y))===draw(b.replace(x,y)),b);
 assert.ok(draw(a)!==draw(a.replace(x,y)),x);
 console.log(a,b,[a,b,guide,guide+' Define names with = and separate statements with semicolons.',JSON.stringify(['replace',x,y])].map(tokens));
}
const projection='space();H=plane(2,1,2,9);P=(0,0,0);F=foot(P,H);segment(P,F);names(F)';
for(const [n,p] of [['2,1,2,9','2,1,2,9'],['2,1,2,9','1,2,2,9']]){
 const a=sampleDrawing(cases[0][0].replace(n,p),0).observations;
 const b=sampleDrawing(projection.replace(n,p),0).observations;
 assert.ok(a.center.every((v,i)=>Math.abs(v-b.points.F[i])<1e-8));
}
// A clean Node process can render a fresh construction without loading examples.
for(const s of ['cut(sphere(7),plane(3,4,0,10)).linked','S=torus(3,.8);P=point(S,0,1);show(S,P)']){
 assert.match(generateDiagram(s,{format:'interactive-svg'}).svg,/<svg/);
}
assert.deepEqual(Object.keys(require.cache).filter(p=>/\/(studies|original-scenes|gallery)\.cjs$/.test(p)),[]);
