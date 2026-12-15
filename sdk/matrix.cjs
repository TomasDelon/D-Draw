'use strict';

// Small matrices only: bounding dimensions keeps work and allocations predictable.
const MAX_DIMENSION = 32;
function shape(A) {
  if (!Array.isArray(A) || A.length < 1 || A.length > MAX_DIMENSION ||
      !Array.isArray(A[0]) || A[0].length < 1 || A[0].length > MAX_DIMENSION) {
    throw new TypeError('Expected a nonempty matrix with dimensions at most 32');
  }
  const n = A[0].length;
  if (!A.every(row => Array.isArray(row) && row.length === n && row.every(Number.isFinite))) {
    throw new TypeError('Expected a rectangular matrix of finite real numbers');
  }
  return [A.length, n];
}
function finite(x) {
  if (!Number.isFinite(x)) throw new RangeError('Matrix result is not finite');
  return x;
}
function identity(n) { return Array.from({length: n}, (_, i) => Array.from({length: n}, (_, j) => +(i === j))); }
function transpose(A) {
  const [m, n] = shape(A);
  return Array.from({length: n}, (_, j) => Array.from({length: m}, (_, i) => A[i][j]));
}
function multiply(A, B) {
  const [m, n] = shape(A), [p, q] = shape(B);
  if (n !== p) throw new RangeError('Matrix dimensions do not match');
  return Array.from({length: m}, (_, i) => Array.from({length: q}, (_, j) => {
    let sum = 0;
    for (let k = 0; k < n; k++) sum = finite(sum + finite(A[i][k] * B[k][j]));
    return sum;
  }));
}
function square(A) {
  const [m, n] = shape(A);
  if (m !== n) throw new RangeError('Expected a square matrix');
  return n;
}
function elimination(A, wantInverse) {
  const n = square(A), a = A.map(row => row.slice()), inv = identity(n);
  let det = 1;
  for (let k = 0; k < n; k++) {
    let pivot = k;
    for (let i = k + 1; i < n; i++) if (Math.abs(a[i][k]) > Math.abs(a[pivot][k])) pivot = i;
    if (a[pivot][k] === 0) {
      if (wantInverse) throw new RangeError('Matrix is singular');
      return 0;
    }
    if (pivot !== k) { [a[k], a[pivot]] = [a[pivot], a[k]]; [inv[k], inv[pivot]] = [inv[pivot], inv[k]]; det = -det; }
    const d = a[k][k];
    if (!wantInverse) det = finite(det * d);
    if (wantInverse) {
      for (let j = 0; j < n; j++) { a[k][j] = finite(a[k][j] / d); inv[k][j] = finite(inv[k][j] / d); }
      for (let i = 0; i < n; i++) if (i !== k) {
        const f = a[i][k];
        for (let j = 0; j < n; j++) { a[i][j] = finite(a[i][j] - f * a[k][j]); inv[i][j] = finite(inv[i][j] - f * inv[k][j]); }
      }
    } else {
      for (let i = k + 1; i < n; i++) {
        const f = a[i][k] / d;
        for (let j = k + 1; j < n; j++) a[i][j] = finite(a[i][j] - f * a[k][j]);
        a[i][k] = 0;
      }
    }
  }
  return wantInverse ? inv : det;
}
function determinant(A) { return elimination(A, false); }
function inverse(A) { return elimination(A, true); }

// One-sided Jacobi rotations avoid squaring the condition number via A^T A.
function svd(A) {
  const n = square(A);
  if (n !== 2 && n !== 3) throw new RangeError('SVD supports 2x2 and 3x3 matrices');
  const scale = Math.max(...A.flat().map(Math.abs));
  const b = A.map(row => row.map(x => scale ? x / scale : 0));
  const v = identity(n);
  for (let sweep = 0; sweep < 64; sweep++) {
    let changed = false;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
      let alpha = 0, beta = 0, gamma = 0;
      for (let i = 0; i < n; i++) { alpha += b[i][p] ** 2; beta += b[i][q] ** 2; gamma += b[i][p] * b[i][q]; }
      if (Math.abs(gamma) <= Number.EPSILON * Math.sqrt(alpha) * Math.sqrt(beta)) continue;
      const zeta = (beta - alpha) / (2 * gamma);
      const t = (zeta >= 0 ? 1 : -1) / (Math.abs(zeta) + Math.hypot(1, zeta));
      const c = 1 / Math.hypot(1, t), s = c * t;
      for (let i = 0; i < n; i++) {
        const bp = b[i][p], bq = b[i][q], vp = v[i][p], vq = v[i][q];
        b[i][p] = c * bp - s * bq; b[i][q] = s * bp + c * bq;
        v[i][p] = c * vp - s * vq; v[i][q] = s * vp + c * vq;
      }
      changed = true;
    }
    if (!changed) break;
  }
  const order = Array.from({length: n}, (_, j) => ({j, norm: Math.hypot(...b.map(row => row[j]))})).sort((a, b) => b.norm - a.norm);
  const U = Array.from({length: n}, () => Array(n).fill(0));
  const V = v.map(row => order.map(({j}) => row[j]));
  const S = Array.from({length: n}, () => Array(n).fill(0));
  for (let col = 0; col < n; col++) {
    const {j, norm} = order[col];
    // Values below roundoff are treated as zero to complete a stable orthonormal basis.
    if (norm > order[0].norm * Number.EPSILON * n) {
      S[col][col] = finite(norm * scale);
      for (let i = 0; i < n; i++) U[i][col] = b[i][j] / norm;
    } else {
      let best, bestNorm = -1;
      for (let axis = 0; axis < n; axis++) {
        const candidate = Array.from({length: n}, (_, i) => +(i === axis));
        for (let k = 0; k < col; k++) {
          const dot = candidate.reduce((sum, x, i) => sum + x * U[i][k], 0);
          for (let i = 0; i < n; i++) candidate[i] -= dot * U[i][k];
        }
        const length = Math.hypot(...candidate);
        if (length > bestNorm) { best = candidate; bestNorm = length; }
      }
      for (let i = 0; i < n; i++) U[i][col] = best[i] / bestNorm;
    }
  }
  return {U, S, V};
}
module.exports = {multiply, transpose, inverse, determinant, svd};
