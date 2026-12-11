import test from "node:test";
import assert from "node:assert/strict";
import { areaUnder, plane, plot, transform, tree } from "../engine/src/geometry.js";

test("function samples, area baseline and both axes use the same projection", () => {
  const spec = { fn: x => x ** 2, domain: [0, 2], segments: 2, project: plane([10, 20], 3, 2) };
  assert.deepEqual(plot(spec).attrs.d, "M10 20 L13 18 L16 12");
  assert.deepEqual(areaUnder(spec, 1).attrs.d, "M10 20 L13 18 L16 12 L16 18 L10 18 Z");
  assert.throws(() => plot({ ...spec, fn: () => Infinity }), /coordinate/);
  assert.deepEqual(transform([[1, 1], [0, 1]], [2, 3]), [5, 3]);
});

test("card trees derive leaf and root metrics and highlight a longest path", () => {
  const a = { at: [0, 2] }, b = { at: [2, 2] };
  const fork = { at: [1, 1], children: [a, b] };
  const root = { at: [0, 0], children: [{ at: [-1, 1] }, fork] };
  const metrics = new Map(), highlighted = [];
  tree(root, (node, size, height) => { metrics.set(node, [size, height]); return []; },
    (parent, child, selected) => { if (selected) highlighted.push([parent, child]); return {}; });
  assert.deepEqual(metrics.get(a), [1, 0]);
  assert.deepEqual(metrics.get(fork), [3, 1]);
  assert.deepEqual(metrics.get(root), [5, 2]);
  assert.deepEqual(highlighted, [[root, fork], [fork, b]]);
  root.children = [root];
  assert.throws(() => tree(root, () => []), /occurs more than once/);
});
