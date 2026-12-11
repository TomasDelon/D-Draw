const colors = { blue: "#4b83a1", teal: "#398d80", violet: "#8870af", gold: "#b68743", neutral: "#718295" };
function packSpatialModel(faces, lines, dots, camera) {
  const model = { version: 1, gridBands: true, camera, positions: [], triangles: [], grid: [], lines: [], dots: [], paint: [], styles: [] };
  const vertices = /* @__PURE__ */ new Map(), materials = /* @__PURE__ */ new Map(), styles = /* @__PURE__ */ new Map(), edges = /* @__PURE__ */ new Map();
  function vertex(p) {
    const v = p.map((x) => Math.round(x * 1e6) / 1e6), key = v.join(",");
    const old = vertices.get(key);
    if (old !== void 0) return old;
    const id = model.positions.length / 3;
    model.positions.push(...v);
    vertices.set(key, id);
    return id;
  }
  function style(a) {
    const key = JSON.stringify(a), old = styles.get(key);
    if (old !== void 0) return old;
    const id = model.styles.push(a) - 1;
    styles.set(key, id);
    return id;
  }
  for (const face of faces) {
    const color = colors[face.palette] ?? colors.blue, name = color + "/" + face.opacity;
    let material = materials.get(name);
    if (material === void 0) {
      material = model.paint.push([color, face.opacity]) - 1;
      materials.set(name, material);
    }
    const v = face.points.map(vertex);
    for (let j = 1; j < v.length - 1; j++) if (v[0] !== v[j] && v[0] !== v[j + 1] && v[j] !== v[j + 1]) model.triangles.push(v[0], v[j], v[j + 1], material);
    for (const i of /* @__PURE__ */ new Set([...face.edges, ...face.alternateEdges, ...face.sparseEdges ?? [], ...face.denseEdges ?? []])) {
      const a = v[i], b = v[(i + 1) % v.length];
      if (a === b) continue;
      const key = Math.min(a, b) + "/" + Math.max(a, b), mask = (face.edges.includes(i) ? 1 : 0) | (face.alternateEdges.includes(i) ? 2 : 0) | (face.sparseEdges?.includes(i) ? 4 : 0) | (face.denseEdges?.includes(i) ? 8 : 0);
      const old = edges.get(key);
      if (old) old[2] |= mask;
      else edges.set(key, [a, b, mask]);
    }
  }
  edges.forEach((e) => model.grid.push(...e));
  for (const l of lines) model.lines.push(vertex(l.a), vertex(l.b), style(l.attrs), l.bias);
  for (const d of dots) model.dots.push(vertex(d.p), d.r, style(d.attrs));
  return model;
}
function refineParameterGrid(fn, us, vs, options) {
  if (!(options.tolerance > 0) || !Number.isFinite(options.tolerance)) throw Error("Positive world-space tolerance expected");
  const depth = Math.max(0, Math.min(6, options.maxDepth ?? 3)), budget = Math.max(1, Math.min(24e3, options.maxFaces ?? 24e3));
  if ((us.length - 1) * (vs.length - 1) > budget) throw Error("Initial grid exceeds adaptive face budget");
  const cache = /* @__PURE__ */ new Map();
  function evaluate(u, v) {
    const key = u + "/" + v;
    let p = cache.get(key);
    if (!p) {
      p = fn(u, v);
      if (p.some((x) => !Number.isFinite(x))) throw Error("Nonfinite adaptive sample");
      cache.set(key, p);
    }
    return p;
  }
  const error = (p, corners) => Math.hypot(...p.map((x, i) => x - corners.reduce((s, q) => s + q[i], 0) / corners.length));
  for (let pass = 0; pass < depth; pass++) {
    const eu = Array(us.length - 1).fill(0), ev = Array(vs.length - 1).fill(0);
    for (let i = 0; i < eu.length; i++) for (let j = 0; j < ev.length; j++) {
      const u = us[i], U = us[i + 1], v = vs[j], V = vs[j + 1], um = (u + U) / 2, vm = (v + V) / 2;
      const a = evaluate(u, v), b = evaluate(U, v), c = evaluate(U, V), d = evaluate(u, V);
      const center = error(evaluate(um, vm), [a, c]);
      const x = Math.max(error(evaluate(um, v), [a, b]), error(evaluate(um, V), [d, c])), y = Math.max(error(evaluate(u, vm), [a, d]), error(evaluate(U, vm), [b, c]));
      eu[i] = Math.max(eu[i], x, x >= y ? center : 0);
      ev[j] = Math.max(ev[j], y, y >= x ? center : 0);
    }
    const order = [...eu.map((err, i) => ({ axis: 0, i, err })), ...ev.map((err, i) => ({ axis: 1, i, err }))].filter((e) => e.err > options.tolerance).sort((a, b) => b.err - a.err);
    const accepted = [/* @__PURE__ */ new Set(), /* @__PURE__ */ new Set()];
    for (const { axis, i } of order) {
      const nu = eu.length + accepted[0].size + (axis === 0 ? 1 : 0), nv = ev.length + accepted[1].size + (axis === 1 ? 1 : 0);
      if (nu * nv <= budget) accepted[axis].add(i);
    }
    if (!accepted.some((s) => s.size)) break;
    const split = (arr, s) => arr.flatMap((x, i) => s.has(i) ? [x, (x + arr[i + 1]) / 2] : [x]);
    us = split(us, accepted[0]);
    vs = split(vs, accepted[1]);
  }
  return [us, vs];
}
export {
  packSpatialModel,
  refineParameterGrid
};
