'use strict';
const assert = require('node:assert/strict');
const { grid } = require('./complex-grid.cjs');
const identity = grid('z', 1, 3);
assert.equal(identity.length, 6);
assert.deepEqual(identity[0][0], [-1, -1, 0]);
assert.deepEqual(identity[0].at(-1), [1, -1, 0]);
const mobius = grid('(z-i)/(z+i)', 1, 3);
assert(mobius.length > 6);
assert(mobius.flat().every(p => p.length === 3 && p.every(Number.isFinite) && p[2] === 0));
for (const expression of ['1/z', 'log(z)', 'sqrt(z)', 'z^0.5']) {
  const paths = grid(expression, 1, 3);
  assert(paths.length > 6, expression);
  assert(paths.flat().every(p => p.every(Number.isFinite)), expression);
}
assert.equal(grid('z^2', 1, 3).length, 6);
assert.equal(grid('exp(sin(z))+cos(z)', 1, 3).length, 6);
for (const bad of ['process.exit()', 'z;1', 'constructor(z)', 'z z', '1e999', '('.repeat(70)+'z'+')'.repeat(70)]) assert.throws(() => grid(bad, 1, 3));
assert.throws(() => grid('z', 0, 3));
assert.throws(() => grid('z', 1, 1000));
console.log('complex grid tests passed');
