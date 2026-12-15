'use strict';
const assert = require('node:assert/strict');
const {multiply, transpose, inverse, determinant, svd} = require('./matrix.cjs');
function close(A, B, tol = 1e-10) {
  assert.equal(A.length, B.length);
  A.forEach((row, i) => { assert.equal(row.length, B[i].length); row.forEach((x, j) => assert.ok(Math.abs(x - B[i][j]) <= tol * Math.max(1, Math.abs(B[i][j])), `${i},${j}: ${x} != ${B[i][j]}`)); });
}
const I = n => Array.from({length:n}, (_, i) => Array.from({length:n}, (_, j) => +(i === j)));
assert.deepEqual(transpose([[1, 2, 3], [4, 5, 6]]), [[1, 4], [2, 5], [3, 6]]);
assert.deepEqual(multiply([[1, 2]], [[3], [4]]), [[11]]);
assert.equal(determinant([[0, 2], [3, 4]]), -6);
assert.equal(determinant([[1, 2], [2, 4]]), 0);
close(multiply([[0, 2], [3, 4]], inverse([[0, 2], [3, 4]])), I(2));
assert.throws(() => inverse([[1, 2], [2, 4]]), /singular/);
for (const A of [ [[3, 1], [1, 3]], [[1, 2], [2, 4]], [[0, 0], [0, 0]], [[2, 0], [0, 2]], [[1, 2, 3], [4, 5, 6], [7, 8, 10]], [[1, 2, 3], [2, 4, 6], [0, 0, 0]], [[3, 0, 0], [0, 3, 0], [0, 0, -3]] ]) {
  const {U, S, V} = svd(A), n = A.length;
  close(multiply(multiply(U, S), transpose(V)), A);
  close(multiply(transpose(U), U), I(n));
  close(multiply(transpose(V), V), I(n));
  for (let i = 0; i < n; i++) { assert.ok(S[i][i] >= 0); if (i) assert.ok(S[i-1][i-1] >= S[i][i]); }
}
assert.throws(() => multiply([[1, 2]], [[1, 2]]), /dimensions/);
assert.throws(() => transpose([[Infinity]]), /finite/);
assert.throws(() => transpose([[1], [1, 2]]), /rectangular/);
assert.throws(() => svd([[1]]), /2x2/);
assert.throws(() => multiply([[Number.MAX_VALUE]], [[2]]), /finite/);
console.log('matrix tests passed');
