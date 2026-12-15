'use strict'

function point(p) {
  if (!Array.isArray(p) || p.length !== 3 || !p.every(Number.isFinite))
    throw new RangeError('points must contain three finite numbers')
}

// Shortest path on the face boundary graph, with vertices identified by coordinates.
function geodesic(faces, start, end) {
  if (!Array.isArray(faces)) throw new TypeError('faces must be an array')
  point(start); point(end)
  const vertices = [], adjacency = [], ids = new Map()
  function vertex(p) {
    point(p)
    const key = JSON.stringify(p)
    if (!ids.has(key)) { ids.set(key, vertices.length); vertices.push(p.slice()); adjacency.push(new Map()) }
    return ids.get(key)
  }
  for (const face of faces) {
    if (!Array.isArray(face) || face.length < 3) throw new RangeError('faces must contain at least three points')
    const indices = face.map(vertex)
    for (let i = 0; i < indices.length; i++) {
      const a = indices[i], b = indices[(i + 1) % indices.length]
      const weight = Math.hypot(...vertices[a].map((v, d) => v - vertices[b][d]))
      if (!Number.isFinite(weight)) throw new RangeError('edge length must be finite')
      adjacency[a].set(b, weight); adjacency[b].set(a, weight)
    }
  }
  if (!vertices.length) return []
  function nearest(p) {
    let best = 0, distance = Infinity
    vertices.forEach((v, i) => {
      const d = Math.hypot(...v.map((x, j) => x - p[j]))
      if (d < distance) { best = i; distance = d }
    })
    return best
  }
  const source = nearest(start), target = nearest(end)
  const distances = Array(vertices.length).fill(Infinity), previous = Array(vertices.length).fill(-1)
  const heap = []
  function push(entry) {
    heap.push(entry)
    let i = heap.length - 1
    while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= entry[0]) break; heap[i] = heap[p]; i = p }
    heap[i] = entry
  }
  function pop() {
    const first = heap[0], last = heap.pop()
    if (heap.length) {
      let i = 0
      while (2 * i + 1 < heap.length) {
        let c = 2 * i + 1
        if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++
        if (heap[c][0] >= last[0]) break
        heap[i] = heap[c]; i = c
      }
      heap[i] = last
    }
    return first
  }
  distances[source] = 0; push([0, source])
  while (heap.length) {
    const [distance, u] = pop()
    if (distance !== distances[u]) continue
    if (u === target) break
    for (const [v, weight] of adjacency[u]) {
      const next = distance + weight
      if (next < distances[v]) { distances[v] = next; previous[v] = u; push([next, v]) }
    }
  }
  if (distances[target] === Infinity) return []
  const path = []
  for (let i = target; i !== -1; i = previous[i]) path.push(vertices[i].slice())
  return path.reverse()
}

// Graph z=f(x,y), with the upward normal.
function curvature(f, x, y, h = 1e-4) {
  if (typeof f !== 'function') throw new TypeError('height must be a function')
  if (![x, y, h].every(Number.isFinite) || !(h > 0) || x + h === x || x - h === x || y + h === y || y - h === y || !Number.isFinite(x + h) || !Number.isFinite(x - h) || !Number.isFinite(y + h) || !Number.isFinite(y - h) || !Number.isFinite(h * h) || h * h === 0)
    throw new RangeError('coordinates and positive step must be finite and distinguishable')
  const sample = (a, b) => {
    const value = f(a, b)
    if (!Number.isFinite(value)) throw new RangeError('height samples must be finite numbers')
    return value
  }
  const c = sample(x, y), xp = sample(x + h, y), xm = sample(x - h, y)
  const yp = sample(x, y + h), ym = sample(x, y - h)
  const pp = sample(x + h, y + h), pm = sample(x + h, y - h)
  const mp = sample(x - h, y + h), mm = sample(x - h, y - h)
  const fx = (xp - xm) / (2 * h), fy = (yp - ym) / (2 * h)
  const fxx = (xp - 2 * c + xm) / (h * h), fyy = (yp - 2 * c + ym) / (h * h)
  const fxy = (pp - pm - mp + mm) / (4 * h * h)
  const q = 1 + fx * fx + fy * fy
  const mean = ((1 + fy * fy) * fxx - 2 * fx * fy * fxy + (1 + fx * fx) * fyy) / (2 * q ** 1.5)
  const gaussian = (fxx * fyy - fxy * fxy) / (q * q)
  if (![fx, fy, fxx, fyy, fxy, mean, gaussian].every(Number.isFinite)) throw new RangeError('curvature is not finite')
  return { mean, gaussian }
}

module.exports = { geodesic, curvature }
