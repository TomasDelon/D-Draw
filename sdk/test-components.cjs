const assert = require('node:assert/strict');
const {extractComponent, composeConstruction} = require('./components.cjs');
const {createRevision, rebuildRevision} = require('./revision.cjs');
const {generateDiagram} = require('./generation.cjs');
const {validateConstruction} = require('./validate-construction.cjs');
const math = require('./source/construction-model.js');
const affine = require('./examples/construction-affine.json');
const inverse = require('./examples/construction-inversion.json');
const triangle = require('./examples/construction-altitudes.json');

const base = {
  kind: 'construction', schemaVersion: 1, id: 'paired', title: 'Two maps',
  viewport: {x: [-6, 6], y: [-6, 6]}, coordinates: 'cartesian',
  points: [{id: 'Origin', type: 'fixed', at: [0, 0]}]
};
function normalize({schemaVersion, kind, ...data}) { return validateConstruction(data) }
const ids = array => array.map(n => n.id);
const revision = createRevision(affine);
const saved = structuredClone(revision);
const part = extractComponent(revision.manifest, {readouts: [2]});
assert.equal(part.sourceRevisionId, revision.manifest.revisionId);
assert.deepEqual(ids(part.points), ['O', 'U', 'V']);
assert.deepEqual(ids(part.shapes), ['v']);
assert.deepEqual(part.readouts, [affine.readouts[2]]);
assert.deepEqual(extractComponent(revision.manifest, {shapes: ['v'], readouts: [2]}), part);
assert.deepEqual(revision, saved);

const left = {component: part, prefix: 'left', bindings: {O: 'Origin'}};
const right = {...left, prefix: 'right'};
const original = structuredClone([base, left, right]);
const spec = composeConstruction(base, [left, right]);
assert.deepEqual(ids(spec.points), ['Origin', 'left_U', 'left_V', 'right_U', 'right_V']);
assert.deepEqual(spec.shapes[1].points, ['Origin', 'right_V']);
assert.deepEqual(spec.readouts.map(q => [q.link, q.point]), [['left_v', 'left_V'], ['right_v', 'right_V']]);
assert.equal(spec.points[1].label, 'U');
assert.equal(spec.points[2].label, 'T(U)');
assert.deepEqual([base, left, right], original);
const data = normalize(spec);
const state = math.initial(data);
const a = math.evaluate(data, state);
const b = math.evaluate(data, {...state, left_UX: -1, left_UY: 1});
assert.notDeepEqual(a.left_V, b.left_V);
assert.deepEqual(a.right_V, b.right_V);
assert.equal(math.quantity(data.readouts[0], b), -0.7);
for (const theme of ['light', 'dark']) {
  const r = createRevision(spec, {theme});
  assert.deepEqual(rebuildRevision(r.manifest), r);
  assert.equal(generateDiagram(spec, {theme, format: 'static-svg'}).status, 'ready');
}
const chain = composeConstruction(base, [left, {...right, bindings: {O: 'Origin', U: 'left_V'}}]);
assert.equal(chain.points.at(-1).point, 'left_V');
assert.deepEqual(normalize(chain).points.at(-1).dependencies, ['left_U']);
console.log('PASS component selection, independent and connected instances, revision roundtrip');

const full = extractComponent(createRevision(inverse).manifest);
const inverted = composeConstruction(base, [{component: full, prefix: 'inv', bindings: {O: 'Origin'}}]);
assert.deepEqual(inverted.presets[1], {name: 'inv Inside', points: {inv_P: [1, 0]}});
assert.deepEqual(inverted.points[1].domain.center, [0, 0]);
assert.equal(inverted.points[2].center, 'Origin');
assert.equal(inverted.points[2].draggable, true);
assert.equal(inverted.shapes[0].center, 'Origin');
assert.equal(generateDiagram(inverted, {preset: 'inv Inside'}).status, 'ready');

const triRevision = createRevision(triangle);
const alt = extractComponent(triRevision.manifest, {shapes: ['altitude-C']});
assert.deepEqual(ids(alt.shapes), ['AB', 'altitude-C']);
assert.deepEqual(ids(alt.points), ['A', 'B', 'C', 'Hc']);
const preset = extractComponent(createRevision('triangle', {variant: 'configured'}).manifest, {presets: ['Base AB']});
const combined = composeConstruction(base, [{component: alt, prefix: 'a'}, {component: preset, prefix: 'b'}]);
assert.deepEqual(normalize(combined).groups, ['a_AB', 'b_AB']);
assert.deepEqual(combined.points.find(p => p.id === 'a_Hc').line, ['a_A', 'a_B']);
assert.equal(combined.shapes[1].showWhen, 'a_AB');
assert.equal(combined.presets[0].reveal, 'b_AB');
assert.equal(generateDiagram(combined, {preset: 'b Base AB'}).status, 'ready');
const fixed = extractComponent(triRevision.manifest, {shapes: ['AB']});
assert.throws(() => composeConstruction(base, [{component: fixed, prefix: 'f'}]), /free point/);
const plus = composeConstruction(base, [left, {component: fixed, prefix: 'f'}]);
assert.equal(plus.shapes.at(-1).toggle, 'f_AB');
console.log('PASS drag source, reveal closure, grouped preset references and fixed fragments');

const badManifest = structuredClone(revision.manifest);
badManifest.source.input.points[0].at[0] = 2;
assert.throws(() => extractComponent(badManifest), /integrity/);
assert.throws(() => extractComponent(createRevision('vector').manifest), /construction/);
for (const s of [{}, {shapes: ['O']}, {points: ['V', 'V']}, {readouts: [4]}, {presets: ['missing']}, {unknown: []}]) {
  assert.throws(() => extractComponent(revision.manifest, s), /selection/);
}
const changed = structuredClone(part);
changed.points[0].at = [1, 1];
assert.throws(() => composeConstruction(base, [{...left, component: changed}]), /integrity/);
assert.throws(() => composeConstruction(base, [left, left]), /Duplicate component prefix/);
assert.throws(() => composeConstruction({...base, points: [...base.points, {id: 'left_U', type: 'fixed', at: [0, 0]}]}, [left]), /Duplicate/);
assert.throws(() => composeConstruction(base, [{...left, bindings: {V: 'Origin'}}]), /fixed or free/);
assert.throws(() => composeConstruction(base, [{...left, bindings: {O: 'right_V'}}, right]), /Unknown binding/);
assert.throws(() => composeConstruction(base, [{...left, bindings: {O: 'Origin', U: 'Origin'}}]), /Conflicting/);
assert.throws(() => composeConstruction(base, [{...left, prefix: '__proto__'}]), /prefix/);
assert.throws(() => composeConstruction(base, [{...left, get bindings() { throw Error('getter ran') }}]), /JSON data/);
assert.throws(() => composeConstruction(base, [{prefix: 'c', component: alt, bindings: {B: 'Origin'}}]), /collapse/);
assert.throws(() => composeConstruction({...base, points: [{id: 'K', type: 'fixed', at: [1, 0]}]},
  [{prefix: 'c', component: full, bindings: {O: 'K'}}]), /Inversion domain/);
assert.throws(() => composeConstruction({...base, shapes: [{id: 'x', type: 'line', points: ['Origin', 'left_U'], toggle: 'c_AB'}]},
  [left, {prefix: 'c', component: alt}]), /Reveal group collision/);
assert.deepEqual([base, left, right], original);
console.log('PASS manifest and component integrity, invalid references, singularities, conflicts');
