const assert=require('node:assert/strict');
const {generateDiagram,createRevision,shareRevision,recoverRevision,reviseRevision,sampleDrawing}=require('./index.cjs');
const source='cut(sphere(1),.38).gallery';
const render=(input,format='static-svg')=>generateDiagram(input,{format,theme:'dark'}).svg;
const poster=render(source);
assert.match(poster,/data-tex="x\^2\+y\^2=1-h\^2/);
assert.match(poster,/data-mesh/);
assert.doesNotMatch(poster,/data-radius|<script|<animate|NaN|Infinity/);
assert.match(render(source+'.radius'),/data-radius/);
assert.doesNotMatch(render('cut(sphere(1),.38)'),/data-mesh/);
assert.throws(()=>render('cut(cylinder(1),0).gallery'));
assert.match(render('cut(sphere(2),1).gallery'),/R\^2-h\^2/);
for(const format of ['static-svg','interactive-svg','animated-svg']){
 const initial=createRevision(source,{format,theme:'dark'});
 const recovered=recoverRevision(shareRevision(initial.manifest,initial.artifact));
 assert.deepEqual(initial,recovered);
 const edit=reviseRevision(recovered.manifest,[{op:'replace',path:'/input',value:'cut(sphere(1),-.5).gallery'}]);
 assert.notEqual(edit.artifact,initial.artifact);
 assert.equal(edit.manifest.parentRevisionId,initial.manifest.revisionId);
 assert.equal(edit.artifact.includes('<script'),format==='interactive-svg');
 assert.equal(edit.artifact.includes('<animateTransform'),format==='animated-svg');
}
assert.equal(sampleDrawing(source,0,{theme:'dark'}).svg,poster);
for(const h of [-1,0,1]){
 const {observations,svg}=sampleDrawing('cut(sphere(1),'+h+').gallery',0);
 assert.equal(observations.radius,h===0?1:0);
 assert.equal(svg.includes('data-point'),h!==0);
}
const plane='cut(sphere(5),z=3)';
assert.match(render(plane),/data-mesh/);
assert.doesNotMatch(render(plane),/data-tex|data-radius/);
assert.match(render(plane+'.radius'),/data-radius/);
assert.equal(sampleDrawing(plane,0).observations.radius,4);
assert.match(render(plane,'interactive-svg'),/data-plane/);
assert.doesNotMatch(render(plane,'animated-svg'),/<script/);
