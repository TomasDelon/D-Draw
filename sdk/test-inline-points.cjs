const assert=require('node:assert/strict');
const {sampleDrawing,createRevision,shareRevision,recoverRevision,expandDrawing}=require('./index.cjs');
const base='A=(0,0);B=(6,0);C=drag(2,4,-3,9,-3,6);triangle(A,B,C);';
const source=base+'P=mid(mid(A,B),C);segment(C,mid(A,B));names();move(C,8,-2)';
const points=(s,t)=>sampleDrawing(s,t).observations.points;
assert.deepEqual(points(source,0).P,[2.5,2]);
assert.deepEqual(points(source,.5).P,[5.5,-1]);
const spec=expandDrawing(source).spec;
assert.deepEqual(spec.points.filter(p=>p.visible!==false).map(p=>p.label),['A','B','C','P']);
assert.equal(spec.points.length,5,'one shared midpoint');
const guides=base+'M=median(C,A,B);H=altitude(C,A,B);names();move(C,8,2)';
assert.deepEqual(points(guides,.5).H,[8,0]);
assert.deepEqual(points(guides,.5).M,[3,0]);
assert.deepEqual(expandDrawing(guides).spec.shapes.map(s=>s.type),['polygon','segment','segment','right-angle']);
const {inspectDrawing,editDrawing}=require('./index.cjs');
assert.deepEqual(inspectDrawing(source,{target:'P'}).object.parents,['A','B','C']);
assert.equal(inspectDrawing(guides,{target:'H'}).object.role,'perpendicular-foot');
assert.deepEqual(inspectDrawing(guides,{target:'M'}).object.parents,['A','B']);
const changed=editDrawing(guides,{op:'replace-relationship',target:'H',relationship:'median',parents:['C','A','B']});
assert.deepEqual(points(changed,.5).H,[3,0]);
const reusable='def(bisect,X,Y,Z);T=mid(X,mid(Y,Z));segment(X,mid(Y,Z));end();'+base+'use(bisect,L,C,A,B);move(C,8,-2)';
assert.deepEqual(points(reusable,.5).L_T,[5.5,-1]);
assert.throws(()=>points(reusable.replace('mid(Y,Z)','mid(Y,A)'),0),/undeclared/);
for(const [expr,error] of [
 ['segment(A,drag(1,2))',/draggable/],
 ['segment(A,mid(A,Z))',/Unknown point Z/],
 ['segment(A,mid(A,B).above)',/style/],
 ['M=mid(A,B);segment(A,mid(A,M)',/Missing/],
 ['segment(A,'+'mid(A,'.repeat(9)+'B'+')'.repeat(10),/eight/],
 ['P=slide(mid(A,B),C)',/control inputs/],
 ['segment(A,mid(A,B));show(inline-1)',/explicitly/],
 ['median(A,B)',/expects 3/],
 ['altitude(A,B,C).fill',/filled/]
])assert.throws(()=>points(base+'\n'+expr,0),e=>/line 2/.test(e.message)&&error.test(e.message));
for(const s of [source,guides,reusable,base+'median(A,B,C);altitude(C,A,B).dash;move(C,7,5)']){
 for(const format of ['static-svg','interactive-svg','animated-svg']){
  const r=createRevision(s,{format});
  assert.equal(recoverRevision(shareRevision(r.manifest,r.artifact)).manifest.source.input,s);
  if(format==='animated-svg')assert.doesNotMatch(r.artifact,/<script/);
 }
}
const medians=require('fs').readFileSync(__dirname+'/examples/verification/medians.dd','utf8').trim();
const centered=expandDrawing(medians).spec.points.find(p=>p.id==='G');
assert.match(centered.labelSide,/Left|Right/,'use the gap between crossing lines for G');
for(const x of [0,6]){
 const svg=sampleDrawing('A=(0,0);B=(6,0);C=('+x+',4);altitude(C,A,B)',0).svg;
 assert.ok(svg.includes('<polyline'),'right-angle marker at endpoint '+x);
}
assert.throws(()=>points(base+'M=median(M,A,B)',0),/Unknown point M/);
const checks=require('./examples/verification/medians.json');
assert.ok(require('./index.cjs').checkDrawing(medians,checks,{samples:145}).ok);
const styled=base+'H=altitude(C,A,B).below.secondary.dash;names(H)';
assert.equal(expandDrawing(styled).spec.points.find(p=>p.id==='H').labelSide,'below');
assert.equal(expandDrawing(styled).spec.shapes[1].dashed,true);
assert.throws(()=>expandDrawing(base+'median(C,A,B).below'),/name|Name/);
console.log('PASS nested points, guides, edits, reusable definitions, limits, SVG recovery and median ratios');
