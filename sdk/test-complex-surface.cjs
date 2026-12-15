'use strict';
const assert = require('node:assert/strict');
const { domain, sheets } = require('./complex-grid.cjs');
const result = domain('z', 1, 4);
assert.equal(result.faces.length, 32);
assert.equal(result.colors.length, result.faces.length);
assert(result.colors.every(c => /^#[0-9a-f]{6}$/.test(c)));
assert(new Set(result.colors).size > 1);
assert(result.faces.flat().every(p => p.length === 3 && p.every(Number.isFinite) && p[2] === 0));
const real = sheets('z', 1, 4, 'real');
const imaginary = sheets('z', 1, 4);
assert(real.flat().every(([x, y, z]) => z === x));
assert(imaginary.flat().every(([x, y, z]) => z === y));
const roots = sheets('sqrt(z)', 1, 5);
assert(roots.length > 0 && roots.length % 2 === 0);
for (let i = 0; i < roots.length; i += 2) {
  roots[i].forEach((p, j) => {
    assert.deepEqual(p.slice(0, 2), roots[i+1][j].slice(0, 2));
    assert.equal(p[2], -roots[i+1][j][2]);
  });
}
for (const face of roots) {
  assert(!face.some(p => p[0] < 0 && p[1] < 0) || !face.some(p => p[0] < 0 && p[1] > 0));
}
for (const expression of ['1/z', 'log(z)', 'sqrt(z)']) {
  assert(sheets(expression, 1, 10).flat().every(p => p.every(Number.isFinite)));
  assert(domain(expression, 1, 10).colors.every(c => /^#[0-9a-f]{6}$/.test(c)));
}
assert.throws(() => domain('z', 1, 101));
assert.throws(() => sheets('z', 0, 4));
assert.throws(() => sheets('z', 1, 4, 'other'));
assert.throws(() => domain('process.exit()', 1, 4));
console.log('complex surface tests passed');
