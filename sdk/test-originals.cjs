const assert=require('node:assert/strict');
const {generateDiagram,createRevision,shareRevision,recoverRevision}=require('./index.cjs');
const source='gallery(torus-cycles)';
const draw=(input,format='static-svg')=>generateDiagram(input,{theme:'dark',format}).svg;
const base=draw(source);
assert.match(base,/Torus and fundamental cycles/);
assert.match(base,/data-material="translucent"/);
assert.match(base,/data-tex=/);
assert.doesNotMatch(base,/<script|NaN|Infinity/);
assert.notEqual(base,draw(source+'.view(15,-40)'));
assert.match(draw(source+'.wireframe'),/data-mesh="true"/);
assert.throws(()=>draw(source+'.view(1,Infinity)'));
assert.throws(()=>draw('gallery(__proto__)'));
for(const recipe of [source,'gallery(mobius).shaded','gallery(torus-slice).h(-.16)','gallery(helicoid).h(.4)','gallery(derivative).a(-1)','gallery(taylor)']){
 const rev=createRevision(recipe,{format:'interactive-svg',theme:'dark'});
 assert.match(rev.artifact,/<script/);
 assert.equal(recoverRevision(shareRevision(rev.manifest,rev.artifact)).manifest.source.input,recipe);
}
assert.throws(()=>draw('gallery(torus-slice).h(4)'));
const {sampleDrawing}=require('./index.cjs');
const linked='gallery(torus-slice).h(.1)';
const sweep=draw(linked,'animated-svg');
assert.doesNotMatch(sweep,/<script|NaN|Infinity/);
assert.match(sweep,/<animate/);
assert.equal(sampleDrawing(linked,0).observations.params.h,.1);
assert.deepEqual(sampleDrawing(linked,1),sampleDrawing(linked,0));
assert.notEqual(sampleDrawing(linked,.25).observations.params.h,.1);
for(const k of ['torus-cycles','trefoil','mobius','saddle','phase-portrait','complex-square','taylor']){
 const s='gallery('+k+')';
 const animated=draw(s,'animated-svg');
 assert.match(animated,/<animateTransform/);
 assert.doesNotMatch(animated,/<script|NaN|Infinity/);
 assert.notDeepEqual(sampleDrawing(s,.2).observations.points,sampleDrawing(s,.6).observations.points);
}
for(const k of ['catenoid','viviani','diffraction','cycloid']){
 const s='gallery('+k+')';
 assert.match(draw(s),/data-tex/);
 assert.match(draw(s,'animated-svg'),/animateTransform/);
}
