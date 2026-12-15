'use strict';

function pointsOf(points) {
  if (!Array.isArray(points) || points.some(p => !Array.isArray(p) || p.length !== 2 || !p.every(Number.isFinite)))
    throw new TypeError('points must be an array of finite [x, y] pairs');
  return points.map(p => [p[0], p[1]]);
}
function unique(points) {
  const seen = new Set();
  return points.filter(p => { const key = `${p[0]},${p[1]}`; if (seen.has(key)) return false; seen.add(key); return true; });
}
function cross(a, b, c) { return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); }
function hull(points) {
  const p = unique(pointsOf(points)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (p.length < 2) return p;
  const half = list => { const h = []; for (const q of list) { while (h.length >= 2 && cross(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } return h; };
  const lower = half(p), upper = half(p.slice().reverse());
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}
function voronoi(points, bounds) {
  const p = pointsOf(points);
  if (!Array.isArray(bounds) || bounds.length !== 4 || !bounds.every(Number.isFinite) || !(bounds[0] < bounds[1]) || !(bounds[2] < bounds[3]))
    throw new RangeError('bounds must be [xmin, xmax, ymin, ymax] with finite increasing limits');
  const [xmin, xmax, ymin, ymax] = bounds;
  return p.map((site, i) => {
    let poly = [[xmin, ymin], [xmax, ymin], [xmax, ymax], [xmin, ymax]];
    for (let j = 0; j < p.length && poly.length; j++) {
      const other = p[j], dx = other[0] - site[0], dy = other[1] - site[1];
      if (i === j || (dx === 0 && dy === 0)) continue;
      const mx = site[0] / 2 + other[0] / 2, my = site[1] / 2 + other[1] / 2;
      const value = q => (q[0] - mx) * dx + (q[1] - my) * dy;
      const next = [];
      for (let k = 0; k < poly.length; k++) {
        const a = poly[k], b = poly[(k + 1) % poly.length], va = value(a), vb = value(b);
        if (va <= 0) next.push(a);
        if ((va < 0 && vb > 0) || (va > 0 && vb < 0)) {
          const t = va / (va - vb); next.push([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
        }
      }
      poly = next.filter((q, k) => k === 0 || q[0] !== next[k - 1][0] || q[1] !== next[k - 1][1]);
      if (poly.length > 1 && poly[0][0] === poly[poly.length - 1][0] && poly[0][1] === poly[poly.length - 1][1]) poly.pop();
    }
    return poly.length >= 3 ? poly : [];
  });
}
function delaunay(points) {
  const original = unique(pointsOf(points)).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (original.length < 3) return [];
  const minX = original[0][0], maxX = original[original.length - 1][0];
  const ys = original.map(p => p[1]), minY = Math.min(...ys), maxY = Math.max(...ys);
  const cx = minX / 2 + maxX / 2, cy = minY / 2 + maxY / 2;
  const scale = Math.max(maxX / 2 - minX / 2, maxY / 2 - minY / 2);
  if (!scale) return [];
  const p = original.map(q => [(q[0] / 2 - cx / 2) / scale, (q[1] / 2 - cy / 2) / scale]);
  const n = p.length;
  p.push([-16, -16], [16, -16], [0, 16]);
  let triangles = [[n, n + 1, n + 2]];
  for (let i = 0; i < n; i++) {
    const edges = new Map(), kept = [];
    for (const tri of triangles) {
      const [a, b, c] = tri.map(k => p[k]), q = p[i];
      const ax = a[0] - q[0], ay = a[1] - q[1], bx = b[0] - q[0], by = b[1] - q[1], cx = c[0] - q[0], cy = c[1] - q[1];
      const det = (ax * ax + ay * ay) * (bx * cy - by * cx) - (bx * bx + by * by) * (ax * cy - ay * cx) + (cx * cx + cy * cy) * (ax * by - ay * bx);
      if (det > 0) {
        for (const [u, v] of [[tri[0], tri[1]], [tri[1], tri[2]], [tri[2], tri[0]]]) {
          const key = u < v ? `${u},${v}` : `${v},${u}`;
          if (edges.has(key)) edges.delete(key); else edges.set(key, [u, v]);
        }
      } else kept.push(tri);
    }
    for (const [u, v] of edges.values()) {
      const orientation = cross(p[u], p[v], p[i]);
      if (orientation > 0) kept.push([u, v, i]);
      else if (orientation < 0) kept.push([v, u, i]);
    }
    triangles = kept;
  }
  return triangles.filter(t => t.every(i => i < n)).map(t => t.map(i => original[i].slice()));
}
module.exports = { hull, voronoi, delaunay };
