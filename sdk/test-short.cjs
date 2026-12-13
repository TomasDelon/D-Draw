const assert = require('node:assert/strict');
const {generateDiagram, createRevision, reviseRevision, rebuildRevision} = require('./index.cjs');
const vector = require('./examples/vector-short.json');
const parabola = require('./examples/parabola-short.json');
const oscillator = require('./examples/oscillator.json');

const a = createRevision(vector);
assert.deepEqual(a.manifest.source.input, vector);
assert.equal(rebuildRevision(a.manifest).artifact, a.artifact);
const b = reviseRevision(a.manifest, [{op:'replace', path:'/input/onto', value:[0,1]}]);
assert.equal(b.manifest.parentRevisionId, a.manifest.revisionId);
assert.notEqual(b.artifact, a.artifact);
assert.equal(b.artifact, createRevision({...vector,onto:[0,-2]}).artifact);
for (const input of [require('./examples/section-short.json'), parabola, oscillator, {...parabola,at:[-1,1]}, {...oscillator,at:[1,1]}, {...vector, vector:[0,0]}]) {
  const interactive = generateDiagram(input);
  assert.equal(interactive.status,'ready');
  assert.match(interactive.svg, /<script /);
  const still = generateDiagram(input,{format:'static-svg',theme:'dark'});
  assert.doesNotMatch(still.svg, /<script|NaN|Infinity/);
}
for (const input of [
  {kind:'sphere-section',height:2,radius:1}, {...vector,onto:[0,0]}, {...vector,vector:[1]}, {...vector,onto:['1',0]},
  {...vector,direction:{}}, {...parabola,at:20}, {...parabola,domain:[1,0]},
  {...parabola,curve:[0,'2']}, {...parabola,curve:'eval(x)'}, {...parabola,at:[]},
  {...parabola,normal:'true'}, {...oscillator,color:'blue'}, {...oscillator,at:null}
]) assert.throws(()=>generateDiagram(input),JSON.stringify(input));
console.log('PASS compact projections, curves, revisions, static and interactive output, invalid inputs');

const poster=(input,profile={})=>generateDiagram(input,{format:'static-svg',profile}).svg;
for(const input of [vector,parabola,oscillator,require('./examples/section-short.json')]){
  assert.doesNotMatch(poster(input),/≈|·|<text[^>]*>f\(x\)/);
}
const clean=poster(parabola);
assert.doesNotMatch(clean,/>[−0-9.]+<|stroke="#d9e2e1"/);
const axesOnly=poster(parabola,{axes:'never'});
assert.equal((clean.match(/<polyline/g)||[]).length-(axesOnly.match(/<polyline/g)||[]).length,2);
const detailed=poster({...parabola,showFunction:true,readouts:['x','slope']},{grid:'always',ticks:'always'});
assert.match(detailed,/>f\(x\)/);
assert.match(detailed,/≈/);
assert.match(detailed,/>0</);
for(const input of [require('./examples/projection.json'),require('./examples/sphere-section.json'),
  require('./examples/construction-affine.json'),require('./examples/cubic-tangent.json')]){
  assert.match(poster(input),/≈/);
  assert.doesNotMatch(poster(input),/·/);
}
assert.throws(()=>poster({...parabola,readouts:['nonsense']}));
assert.throws(()=>poster({...parabola,showFunction:'yes'}));
console.log('PASS minimal defaults and explicit annotations');
