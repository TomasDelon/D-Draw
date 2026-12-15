'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const definitions = require('./definitions.cjs');

const { createDefinition } = definitions;
const inputs = (min, max, length) =>
  Array.from({ length }, (_, i) => min + (max - min) * i / (length - 1));

test('each definition exposes a standalone source and matching interactive SVG', () => {
  assert.equal(definitions.length, 5);
  for (const { title, source, svg } of definitions) {
    assert.equal(vm.runInNewContext(source), svg, title);
    assert.match(svg, /<script><!\[CDATA\[/);
    assert.match(svg, /role="slider"/);
    assert.match(svg, /∃ [NδK]/);
    assert.doesNotMatch(svg, /aria-label="∃/);
  }
});

test('the sequence witness works at reciprocal boundaries and for the unbounded tail', () => {
  const d = createDefinition('sequence');
  for (const eps of [...inputs(.01, 3, 151), ...[2, 4, 8, 16, 32, 64].map(k => 1 / k)]) {
    const n0 = d.witness({ eps });
    assert.ok(1 / n0 < eps);
    if (n0 > 1) assert.ok(1 / (n0 - 1) >= eps);
    for (const n of [n0, n0 + 1, n0 + 50000]) assert.ok(Math.abs(d.f(n) - d.target) < eps);
  }
});

test('the limit and point-continuity witnesses control the open input interval', () => {
  for (const kind of ['limit', 'continuity']) {
    const d = createDefinition(kind);
    for (const eps of inputs(.001, 3, 67)) {
      const delta = d.witness({ eps });
      for (const x of inputs(d.xmin, d.xmax, 127)) {
        const distance = Math.abs(x - d.center);
        if (kind === 'limit' && distance === 0) continue;
        if (distance + 1e-12 < delta) assert.ok(Math.abs(d.f(x) - d.target) < eps);
      }
    }
  }
});

test('the uniform witness stays fixed across anchors and works on sampled pairs', () => {
  const d = createDefinition('uniform');
  const samples = inputs(d.xmin, d.xmax, 69);
  for (const eps of inputs(.02, 2.7, 37)) {
    const delta = d.witness({ eps });
    for (const x of samples) {
      for (const y of samples) {
        assert.equal(d.witness({ eps, x, y }), delta);
        if (Math.abs(x - y) + 1e-12 < delta) assert.ok(Math.abs(d.f(x) - d.f(y)) < eps);
      }
    }
  }
});

test('the Lipschitz witness is pair-independent and permits equality', () => {
  const d = createDefinition('lipschitz');
  const k = d.witness({});
  const samples = inputs(d.xmin, d.xmax, 83);
  for (const x of samples) {
    for (const y of samples) {
      assert.equal(d.witness({ x, y }), k);
      assert.ok(Math.abs(d.f(x) - d.f(y)) <= k * Math.abs(x - y) + 1e-12);
    }
  }
  assert.ok(Math.abs((d.f(2) - d.f(1)) - k * (2 - 1)) < 1e-12);
});
