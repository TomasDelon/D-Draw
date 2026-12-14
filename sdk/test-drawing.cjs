const assert=require('node:assert/strict');
const {expandDrawing,createRevision,generateDiagram,rebuildRevision}=require('./index.cjs');
const source=`A=(-3,-1)
B=(3,-1)
C=drag(1,2)
H=foot(C,A,B)
polygon(A,B,C).fill
segment(C,H).dash
right(A,H,C)
labels(A,B,C)`;
const graph=expandDrawing(source).spec;
assert.deepEqual(graph.points.map(p=>p.type),['fixed','fixed','free','projection']);
assert.equal(graph.points[3].label,null);
assert.equal(graph.shapes[1].dashed,true);
assert.equal(graph.shapes[2].type,'right-angle');
const still=s=>generateDiagram(s,{format:'static-svg'}).svg;
// Compare numeric coordinates individually. Rounding both sides to a fixed
// grid would reject tiny differences that straddle a rounding boundary.
function equivalent(a,b){
 // The compact document adds responsive framing to the same artwork.
 assert.match(a,/^<svg style="max-width:100%;height:auto" /);
 a=a.replace(/^<svg style="max-width:100%;height:auto" /,'<svg ');
 const numbers=/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi;
 assert.equal(a.replace(numbers,'#'),b.replace(numbers,'#'));
 const expected=b.match(numbers);
 a.match(numbers).forEach((value,i)=>assert.ok(Math.abs(value-expected[i])<1e-6,value+' vs '+expected[i]));
}
equivalent(still(source),still(graph));
assert.doesNotMatch(still(source),/NaN|Infinity|<script/);
assert.match(still('A=(0,0);B=(1,1);segment(A,B)'),/<line /);
assert.match(still('A=drag(1,1);B=rotate(A,90);vector(A,B)'),/<polyline /);
for(const [input,why] of [
 ['A=(1,2)\nB=mid(A,Z)',/line 2.*Z/i],['A=(1,1);A=(2,2)',/duplicate/i],
 ['P=mid(P,P)',/line 1/],['A=(1,2);segment(A,A).bad',/bad/],
 ['A=(0,0);B=drag(0,0);C=foot(A,A,B)',/Degenerate projection/],
 ['P=drag(0,0);P.x=2',/line 1/],['A=drag(1,2);circle(A,-1)',/radius/],
 ['A=drag(1,1);evil(A)',/evil/],['A=(1,2);B=drag(1,1);move(A,0,0)',/free/],
 ['constructor=(1,2)',/name/],['A=(1,NaN)',/number/]
])assert.throws(()=>still(input),why,input);
for(const [expression,spec] of [
 ['project(3,4,1,0)',require('./examples/vector-short.json')],
 ['normal([0,0,.5],1)',require('./examples/parabola-short.json')],
 ['secant(sin,-1,1)',{kind:'curve',curve:'sin',at:[-1,1]}],
 ['tangent(cos,0)',{kind:'curve',curve:'cos',at:0}]
]){
 equivalent(still(expression),still(spec));
 const r=createRevision(expression);
 assert.equal(rebuildRevision(r.manifest).artifact,r.artifact);
}
console.log('PASS geometry, styles, compiler equivalence, compact calculus, vector projections and rejection cases');
assert.throws(()=>generateDiagram('A=drag(0,0).hide;B=shift(A,1,1)'),/visible.*handle/i);
assert.match(still('A=drag(0,0).hide;B=shift(A,1,1)'),/<circle/);
assert.match(generateDiagram('O=(0,0);A=ring(O,2,0,1,3).hide;B=inverse(A,O,2)').svg,/<script/);
for(const line of ['circle(A,-1)','move(A,9,10)','B=drag(1,1,4,0,1,3)']){
 assert.throws(()=>still('A=drag(0,0)\n'+line),/line 2/i);
}

const abc='A=(0,0);B=(1,0);C=drag(0,1);';
assert.equal(still(abc+'path(A,B,C).dash'),still(abc+'segment(A,B).dash;segment(B,C).dash'));
assert.equal(still(abc+'vectors(A,B,C)'),still(abc+'vector(A,B);vector(B,C)'));
assert.equal(still(abc+'D=translate(C,A,B)'),still(abc+'D=shift(C,1,0)'));
assert.equal(expandDrawing(abc+'product(A,B,C)').spec.readouts[0].kind,'distanceProduct');
for(const s of ['path(A)','vectors(A,X)','path(A,B).fill','D=translate(A,C)','fit(2)','names(X)'])
 assert.throws(()=>expandDrawing(abc+s),/Drawing line 1/);
const fit=expandDrawing('O=(0,0);P=on(O,1,0);Q=scale(P,3);spin(P);fit()').spec;
assert.ok(fit.viewport.x[0]<-3&&fit.viewport.y[1]>3);
const named=expandDrawing('A=(-2,0).below;B=(2,0);C=(0,2);polygon(A,B,C);names()').spec;
assert.equal(named.points[0].labelSide,'below');
assert.equal(named.points[2].labelSide,'above');
const crossing=expandDrawing('A=(-2,0);B=(2,0);M=mid(A,B);path(A,M,B);C=(0,2);segment(M,C);names(M)').spec;
assert.equal(crossing.points[2].labelSide,'below');
const vertical=expandDrawing('A=(0,-2).hide;B=(0,2).hide;M=mid(A,B);segment(A,B);names(M)').spec;
assert.ok(['left','right'].includes(vertical.points[2].labelSide));
assert.equal(require('./motion.cjs').sampleDrawing('O=(0,0);P=on(O,3,0);Q=inverse(P,O,2);product(O,P,Q)',0).observations.quantities['quantity-0'],4);
const edge='P=drag(0,0,-1,1,-1,1).left;view(-1,1,-1,1);names();move(P,-1,0)';
for(const phase of [0,.49,.5,1]){
 const svg=require('./motion.cjs').sampleDrawing(edge,phase).svg;
 const x=Number(svg.match(/<circle cx="([^"]+)/)[1]);
 const label=Number(svg.match(/<text .*?translate\(([^ ]+)/)[1]);
 assert.ok(Math.abs(label-x+15)<1e-6);
}
const hidden='P=drag(0,0);Q=scale(P,4).hide;vector(P,Q);move(P,1,1);fit()';
assert.ok(expandDrawing(hidden).spec.viewport.x[1]>6);
assert.ok(still('ABCDEFGHIJKLMNOPQRSTUVWXY=(0,0).hide;B=(1,1);names()').includes('>B</text>'));
assert.match(still('cut(horn(1),.999).radius'),/data-point/);
const longName=still('A=(0,-2).hide;B=(0,2).hide;Center=mid(A,B);segment(A,B);names()');
assert.ok(Math.abs(Number(longName.match(/<text .*?translate\(([^ ]+)/)[1])-320)>=45);
console.log('PASS stable edges, full-domain framing, hidden points and subpixel horn tips');
const orbit='P=drag(2,0,-2,2,-1,1);ellipse(P,2,1);trace(P)';
assert.equal(still(orbit),still(orbit+';lock()'));
const animate=s=>generateDiagram(s,{format:'animated-svg'}).svg;
assert.equal(animate(orbit),animate(orbit+';lock()'));
for(const input of ['lock()',orbit+';lock(P)',orbit+';lock();lock()','project(3,4,1,0);move(direction,55);lock()','P=drag(0,0).hide;B=drag(1,1);move(P,1,1);lock()'])
 assert.throws(()=>expandDrawing(input),/lock/);
console.log('PASS lock syntax and identical static and script-free output');
