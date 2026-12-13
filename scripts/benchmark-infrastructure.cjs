// Run with Node 22 and Python 3. Each edit starts from the same three cached parts.
const assert = require('node:assert/strict');
const {performance} = require('node:perf_hooks');
const {createBuildSession, createRevision, reviseRevision} = require('../sdk/index.cjs');

const initial = {
  schemaVersion: 1, kind: 'composition', base: 'vector',
  layers: [
    {input:'triangle', x:8, y:8, width:90, height:54},
    {input:'secant', x:155, y:8, width:90, height:54}
  ]
};
const replace = (path, value) => [{op:'replace', path:'/input/' + path, value}];
const edits = [
  ['move inset', replace('layers/0/x', 16), 3, 0],
  ['change inset', replace('layers/0/input', 'vector'), 2, 1],
  ['change base', replace('base', 'triangle'), 2, 1]
];
const samples = 12;
function timed(manifest, patch, session) {
  const start = performance.now();
  const result = reviseRevision(manifest, patch, session);
  return {result, ms:performance.now() - start};
}
function median(times) {
  const sorted = times.slice().sort((a,b) => a-b);
  return +((sorted[samples/2-1] + sorted[samples/2])/2).toFixed(3);
}
const results = [];
for (const [edit, patch, hits, misses] of edits) {
  const full = [], cached = [];
  for (let i=-2; i<samples; i++) {
    const session = createBuildSession();
    const {manifest} = createRevision(initial, {}, session);
    const before = session.stats();
    const run = withCache => timed(manifest, patch, withCache ? session : undefined);
    const first = run(i%2 === 0);
    const second = run(i%2 !== 0);
    const [warm, cold] = i%2 === 0 ? [first, second] : [second, first];
    assert.deepEqual(warm.result, cold.result);
    const after = session.stats();
    assert.equal(after.hits - before.hits, hits);
    assert.equal(after.misses - before.misses, misses);
    if (i>=0) {full.push(cold.ms); cached.push(warm.ms);}
  }
  results.push({edit, hits, misses, fullMedianMs:median(full), cachedMedianMs:median(cached)});
}
console.log(JSON.stringify({node:process.version, platform:process.platform, samples, results}, null, 2));
