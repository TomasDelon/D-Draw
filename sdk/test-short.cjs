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
