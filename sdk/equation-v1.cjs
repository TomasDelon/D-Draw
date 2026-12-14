// Frozen standalone viewer for simple equations authored at 2e57dce. Its function bytes are part of existing revision hashes.
module.exports=function spatial(){
const __modules={
"engine/src/core.js":[function(loadLocal,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.circle = circle;
exports.el = el;
exports.embeddedSvg = embeddedSvg;
exports.group = group;
exports.label = label;
exports.line = line;
exports.path = path;
exports.raw = raw;
exports.rect = rect;
exports.renderDiagram = renderDiagram;
exports.renderNode = renderNode;
exports.text = text;
function el(tag, attrs = {}, children = []) {
return { kind: "element", tag, attrs, children };
}
function raw(svg) {
return { kind: "raw", svg };
}
function text(value) {
return { kind: "text", value };
}
function group(children, attrs = {}) {
return el("g", attrs, children);
}
function path(d, attrs = {}) {
return el("path", { d, ...attrs });
}
function line(x1, y1, x2, y2, attrs = {}) {
return el("line", { x1, y1, x2, y2, ...attrs });
}
function circle(cx, cy, r, attrs = {}) {
return el("circle", { cx, cy, r, ...attrs });
}
function rect(x, y, width, height, attrs = {}) {
return el("rect", { x, y, width, height, ...attrs });
}
function embeddedSvg(source, x, y, width, height, attrs = {}) {
const href = "data:image/svg+xml;charset=utf-8,"+ encodeURIComponent(source);
return el("image", { x, y, width, height, href, ...attrs });
}
function label(tex, x, y, options = {}) {
return { ...options, kind: "math", tex, x, y };
}
function xmlText(value) {
return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function xmlAttribute(value) {
return xmlText(value).replace(/"/g, "&quot;").replace(/\r/g, "&#13;").replace(/\n/g, "&#10;").replace(/\t/g, "&#9;");
}
function xmlName(value) {
if (!/^[A-Za-z_][A-Za-z0-9_.:-]*$/.test(value)) {
throw new Error(`Invalid SVG name: ${value}`);
}
return value;
}
function finite(value, name) {
if (!Number.isFinite(value))
throw new Error(`Expected a finite ${name}`);
return value;
}
function attributes(attrs) {
let result = "";
for (const key of Object.keys(attrs).sort()) {
const value = attrs[key];
if (value == null)
continue;
if (typeof value === "number")
finite(value, key);
result += ` ${xmlName(key)}="${xmlAttribute(String(value))}"`;
}
return result;
}
function checkPrecision(value) {
if (value !== void 0 && (!Number.isInteger(value) || value < 0 || value > 100)) {
throw new RangeError("Placement precision must be an integer between 0 and 100");
}
}
function labelViewport(math, node, size, box, precision) {
let width = finite(math.width * size, "label width");
let above = finite(math.height * size, "label ascent");
let height = finite(above + math.depth * size, "label height");
if (width < 0 || height < 0)
throw new Error("Math SVG dimensions must be nonnegative");
const close = (a, b) => Math.abs(a - b) <= 1e-10 * Math.max(1, Math.abs(a), Math.abs(b));
if (precision !== void 0 && close(box[2] / 1e3, math.width) && close(-box[1] / 1e3, math.height) && close((box[1] + box[3]) / 1e3, math.depth)) {
const scale = size / 1e3;
width = box[2] * scale;
above = -box[1] * scale;
height = box[3] * scale;
}
const anchor = node.anchor ?? "middle";
const offset = { start: 0, middle: width / 2, end: width }[anchor];
const x = finite(node.x - offset, "label x");
const y = finite(node.y - above, "label y");
const format = (n) => precision === void 0 ? n : n.toFixed(precision);
return { width: format(width), height: format(height), x: format(x), y: format(y), "aria-hidden": true };
}
function sizedMathSvg(math, node, size, precision) {
const svg = math.svg;
const opening = /^\s*<svg\b((?:[^<>"']|"[^"]*"|'[^']*')*)>/.exec(svg);
if (!opening)
throw new Error("The math renderer must return a complete SVG element");
const keep = [];
let box;
const rootAttributes = /\s+([^\s=/>]+)\s*=\s*("[^"]*"|'[^']*')/gy;
const source = opening[1].trimEnd();
let index = 0;
while (index < source.length) {
const pair = rootAttributes.exec(source);
if (!pair)
throw new Error("Invalid attribute on the math SVG");
index = rootAttributes.lastIndex;
const name = pair[1];
if (name === "viewBox")
box = pair[2].slice(1, -1).trim().split(/[\s,]+/).map(Number);
if (!["width", "height", "x", "y", "aria-hidden"].includes(name))
keep.push(pair[0]);
}
if (!box || box.length !== 4 || !box.every(Number.isFinite) || box[2] < 0 || box[3] < 0) {
throw new Error("The math SVG needs a valid viewBox for scaling");
}
const placement = attributes(labelViewport(math, node, size, box, precision));
return `<svg${keep.join("")}${placement}>${svg.slice(opening[0].length)}`;
}
function renderLabel(node, renderMath, defaultPrecision) {
if (!renderMath)
throw new Error("A math renderer is required for TeX labels");
const size = finite(node.fontSize ?? 16, "font size");
if (size <= 0)
throw new Error("Font size must be positive");
const precision = node.placementPrecision ?? defaultPrecision;
checkPrecision(precision);
const math = renderMath(node.tex, node.display ?? false);
const svg = sizedMathSvg(math, node, size, precision);
const attrs = { role: "img", "aria-label": node.tex, ...node.attrs, "data-tex": node.tex };
return `<g${attributes(attrs)}>${svg}</g>`;
}
function renderNode(node, renderMath, labelPrecision) {
switch (node.kind) {
case "text":
return xmlText(node.value);
case "raw":
return node.svg;
case "math":
return renderLabel(node, renderMath, labelPrecision);
case "element": {
const tag = xmlName(node.tag);
const children = node.children.map((child) => renderNode(child, renderMath, labelPrecision)).join("");
return `<${tag}${attributes(node.attrs)}>${children}</${tag}>`;
}
default:
throw new Error("Unknown diagram node");
}
}
function sceneScope(diagram) {
const source = JSON.stringify(diagram);
let hash = 2166136261;
for (let i = 0; i < source.length; i++) {
hash = Math.imul(hash ^ source.charCodeAt(i), 16777619);
}
return `diagram-${(hash >>> 0).toString(36)}`;
}
function renderDiagram(diagram, renderMath, options = {}) {
if ("source"in diagram)
return diagram.source;
checkPrecision(options.labelPlacementPrecision);
const box = diagram.viewBox;
if (box.length !== 4 || box[2] <= 0 || box[3] <= 0)
throw new Error("Invalid diagram viewBox");
const viewBox = box.map((value) => finite(value, "viewBox coordinate")).join(" ");
const attrs = attributes({
xmlns: "http://www.w3.org/2000/svg",
"xmlns:xlink": "http://www.w3.org/1999/xlink",
role: diagram.title ? "img": void 0,
...diagram.attrs,
viewBox
});
const title = diagram.title === void 0 ? "": `<title>${xmlText(diagram.title)}</title>`;
const desc = diagram.description === void 0 ? "": `<desc>${xmlText(diagram.description)}</desc>`;
const meta = diagram.metadata === void 0 ? "": `<metadata>${xmlText(JSON.stringify(diagram.metadata))}</metadata>`;
let labelIndex = 0;
let scope = options.idPrefix;
if (scope !== void 0 && !/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(scope)) {
throw new Error("Use a valid SVG ID prefix");
}
const scopedMath = renderMath && ((tex, display) => {
scope ??= sceneScope(diagram);
return renderMath(tex, display, `${scope}-label-${++labelIndex}`);
});
const body = diagram.children.map((node) => renderNode(node, scopedMath, options.labelPlacementPrecision)).join("");
return `<svg${attrs}>${title}${desc}${meta}${body}</svg>`;
}

},{}],
"engine/src/spatial-model.js":[function(loadLocal,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.packSpatialModel = packSpatialModel;
exports.refineParameterGrid = refineParameterGrid;
const colors = { blue: "#4b83a1", teal: "#398d80", violet: "#8870af", gold: "#b68743", neutral: "#718295" };
function packSpatialModel(faces, lines, dots, camera) {
const model = { version: 1, gridBands: true, camera, positions: [], triangles: [], grid: [], lines: [], dots: [], paint: [], styles: [] };
const vertices = new Map(), materials = new Map(), styles = new Map(), edges = new Map();
function vertex(p) {
const v = p.map((x) => Math.round(x * 1e6) / 1e6), key = v.join(",");
const old = vertices.get(key);
if (old !== void 0)
return old;
const id = model.positions.length / 3;
model.positions.push(...v);
vertices.set(key, id);
return id;
}
function style(a) {
const key = JSON.stringify(a), old = styles.get(key);
if (old !== void 0)
return old;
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
for (let j = 1; j < v.length - 1; j++)
if (v[0] !== v[j] && v[0] !== v[j + 1] && v[j] !== v[j + 1])
model.triangles.push(v[0], v[j], v[j + 1], material);
for (const i of new Set([...face.edges, ...face.alternateEdges, ...face.sparseEdges ?? [], ...face.denseEdges ?? []])) {
const a = v[i], b = v[(i + 1) % v.length];
if (a === b)
continue;
const key = Math.min(a, b) + "/" + Math.max(a, b), mask = (face.edges.includes(i) ? 1 : 0) | (face.alternateEdges.includes(i) ? 2 : 0) | (face.sparseEdges?.includes(i) ? 4 : 0) | (face.denseEdges?.includes(i) ? 8 : 0);
const old = edges.get(key);
if (old)
old[2] |= mask;
else
edges.set(key, [a, b, mask]);
}
}
edges.forEach((e) => model.grid.push(...e));
for (const l of lines)
model.lines.push(vertex(l.a), vertex(l.b), style(l.attrs), l.bias);
for (const d of dots)
model.dots.push(vertex(d.p), d.r, style(d.attrs));
return model;
}
function refineParameterGrid(fn, us, vs, options) {
if (!(options.tolerance > 0) || !Number.isFinite(options.tolerance))
throw Error("Positive world-space tolerance expected");
const depth = Math.max(0, Math.min(6, options.maxDepth ?? 3)), budget = Math.max(1, Math.min(24e3, options.maxFaces ?? 24e3));
if ((us.length - 1) * (vs.length - 1) > budget)
throw Error("Initial grid exceeds adaptive face budget");
const cache = new Map();
function evaluate(u, v) {
const key = u + "/" + v;
let p = cache.get(key);
if (!p) {
p = fn(u, v);
if (p.some((x) => !Number.isFinite(x)))
throw Error("Nonfinite adaptive sample");
cache.set(key, p);
}
return p;
}
const error = (p, corners) => Math.hypot(...p.map((x, i) => x - corners.reduce((s, q) => s + q[i], 0) / corners.length));
for (let pass = 0; pass < depth; pass++) {
const eu = Array(us.length - 1).fill(0), ev = Array(vs.length - 1).fill(0);
for (let i = 0; i < eu.length; i++)
for (let j = 0; j < ev.length; j++) {
const u = us[i], U = us[i + 1], v = vs[j], V = vs[j + 1], um = (u + U) / 2, vm = (v + V) / 2;
const a = evaluate(u, v), b = evaluate(U, v), c = evaluate(U, V), d = evaluate(u, V);
const center = error(evaluate(um, vm), [a, c]);
const x = Math.max(error(evaluate(um, v), [a, b]), error(evaluate(um, V), [d, c])), y = Math.max(error(evaluate(u, vm), [a, d]), error(evaluate(U, vm), [b, c]));
eu[i] = Math.max(eu[i], x, x >= y ? center : 0);
ev[j] = Math.max(ev[j], y, y >= x ? center : 0);
}
const order = [...eu.map((err, i) => ({ axis: 0, i, err })), ...ev.map((err, i) => ({ axis: 1, i, err }))].filter((e) => e.err > options.tolerance).sort((a, b) => b.err - a.err);
const accepted = [new Set(), new Set()];
for (const { axis, i } of order) {
const nu = eu.length + accepted[0].size + (axis === 0 ? 1 : 0), nv = ev.length + accepted[1].size + (axis === 1 ? 1 : 0);
if (nu * nv <= budget)
accepted[axis].add(i);
}
if (!accepted.some((s) => s.size))
break;
const split = (arr, s) => arr.flatMap((x, i) => s.has(i) ? [x, (x + arr[i + 1]) / 2] : [x]);
us = split(us, accepted[0]);
vs = split(vs, accepted[1]);
}
return [us, vs];
}

},{}],
"engine/src/geometry3d.js":[function(loadLocal,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.unit = exports.trefoil = exports.torus = exports.sub = exports.sphere = exports.norm = exports.mul = exports.mobius = exports.klein = exports.dot = exports.cross = exports.add = exports.Scene3D = void 0;
exports.camera = camera;
exports.linspace = linspace;
const core_js_1 = loadLocal("./core.js");
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
exports.add = add;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
exports.sub = sub;
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
exports.mul = mul;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
exports.dot = dot;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
exports.cross = cross;
const norm = (a) => Math.hypot(...a);
exports.norm = norm;
const unit = (a) => {
const n = norm(a);
if (n < 1e-12)
throw new Error("Zero direction");
return mul(a, 1 / n);
};
exports.unit = unit;
const mean = (a) => mul(a.reduce(add, [0, 0, 0]), 1 / a.length);
const round = (v) => Number(v.toFixed(3));
function check(v) {
if (!v.every(Number.isFinite))
throw Error("Nonfinite 3D point");
return v;
}
function camera({ azimuth: a, elevation: b }) {
const right = [-Math.sin(a), Math.cos(a), 0];
const up = [-Math.sin(b) * Math.cos(a), -Math.sin(b) * Math.sin(a), Math.cos(b)];
const toward = [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)];
return { right, up, toward, coordinates: (p) => [dot(p, right), -dot(p, up), dot(p, toward)] };
}
function linspace(a, b, n) {
if (!Number.isInteger(n) || n < 1 || n > 2048 || !Number.isFinite(a + b))
throw Error("Invalid sample range");
return Array.from({ length: n + 1 }, (_, i) => i === n ? b : a + (b - a) * i / n);
}
const palettes = {
blue: ["#557483", "#668894", "#789ca8", "#8eafb9", "#a4c0c8", "#bdd1d5"],
teal: ["#487c78", "#58918a", "#6ba49c", "#82b6aa", "#9cc5bc", "#b7d6cf"],
violet: ["#6d6788", "#80799c", "#918bac", "#a59fbc", "#b8b2cd", "#d0c9dc"],
gold: ["#8b7352", "#a28b64", "#b59e78", "#c7b38f", "#d9c8a9", "#e7d9c0"],
neutral: ["#5e6773", "#747e89", "#89949f", "#a0abb4", "#b5bec6", "#cdd3d8"]
};
const light = unit([0.25, -0.5, 1]);
const baseColors = {
blue: [62, 116, 146],
teal: [47, 126, 113],
violet: [109, 87, 151],
gold: [151, 109, 54],
neutral: [100, 113, 129]
};
function tone(palette, intensity) {
const c = baseColors[palette] ?? baseColors.blue;
return "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v * intensity))).toString(16).padStart(2, "0")).join("");
}
const spatial_model_js_1 = loadLocal("./spatial-model.js");
class Scene3D {
sources = [];
faces = [];
segments = [];
dots = [];
samples = [];
addSurface(fn, o) {
let nu = o.nu ?? 36, nv = o.nv ?? 24;
if (nu * nv > 24e3)
throw Error("Surface mesh is too large");
let us = linspace(...o.u, nu), vs = linspace(...o.v, nv);
if (o.adaptive) {
[us, vs] = (0, spatial_model_js_1.refineParameterGrid)(fn, us, vs, o.adaptive);
nu = us.length - 1;
nv = vs.length - 1;
}
const grid = us.map((u) => vs.map((v) => check(fn(u, v))));
this.samples.push(...grid.flat());
const mu = o.meshU ?? 6, mv = o.meshV ?? 4;
for (let i = 0; i < nu; i++)
for (let j = 0; j < nv; j++) {
const points = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]];
const n = cross(sub(points[1], points[0]), sub(points[3], points[0]));
const n2 = cross(sub(points[2], points[1]), sub(points[0], points[1]));
const n3 = norm(n) > 1e-10 ? n : n2;
if (norm(n3) < 1e-10)
continue;
const edges = [];
if (mv > 0 && j % mv === 0)
edges.push(0);
if (mu > 0 && i === nu - 1)
edges.push(1);
if (mv > 0 && j === nv - 1)
edges.push(2);
if (mu > 0 && i % mu === 0)
edges.push(3);
const alternateEdges = mu === 0 && mv === 0 ? [...j % 3 === 0 ? [0] : [], ...i % 12 === 0 ? [3] : []] : edges;
const band = (u, v) => [...j % v === 0 ? [0] : [], ...i === nu - 1 ? [1] : [], ...j === nv - 1 ? [2] : [], ...i % u === 0 ? [3] : []];
const sparseEdges = band(Math.max(2, 2 * (mu || 12)), Math.max(2, 2 * (mv || 3)));
const denseEdges = band(Math.max(1, Math.floor((mu || 12) / 2)), Math.max(1, Math.floor((mv || 3) / 2)));
this.faces.push({ points, normal: unit(n3), edges, alternateEdges, sparseEdges, denseEdges, palette: o.palette ?? "blue", opacity: o.opacity ?? 1, material: o.material, meshWidth: o.meshWidth, meshOpacity: o.meshOpacity });
}
this.sources.push({ fn, o });
return this;
}
addPolyline(points, attrs = {}, bias = 0) {
points.forEach((p) => this.samples.push(check(p)));
for (let i = 1; i < points.length; i++)
this.segments.push({ a: points[i - 1], b: points[i], attrs, bias });
return this;
}
addCurve(fn, o) {
return this.addPolyline(linspace(...o.domain, o.segments ?? 180).map(fn), o.attrs, o.bias);
}
addSegment(a, b, attrs = {}, bias = 0) {
return this.addPolyline([a, b], attrs, bias);
}
addPoint(p, r = 3, attrs = { fill: "currentColor", stroke: "none" }) {
this.samples.push(check(p));
this.dots.push({ p, r, attrs });
return this;
}
addTube(fn, o) {
const span = o.domain[1] - o.domain[0], h = Math.abs(span) * 1e-5;
const tube = (t, v) => {
const center = fn(t), tangent = unit(sub(fn(t + h), fn(t - h)));
const ref = Math.abs(tangent[2]) < 0.92 ? [0, 0, 1] : [0, 1, 0];
const n = unit(cross(tangent, ref)), b = cross(tangent, n);
return add(center, mul(add(mul(n, Math.cos(v)), mul(b, Math.sin(v))), o.radius));
};
return this.addSurface(tube, { u: o.domain, v: [0, 2 * Math.PI], nu: o.segments ?? 144, nv: o.radial ?? 12, meshU: 0, meshV: 0, palette: o.palette ?? "teal" });
}
preview() {
if (this.faces.length <= 550)
return this;
const low = new Scene3D();
for (const { fn, o } of this.sources) {
const nu = o.nu ?? 36, nv = o.nv ?? 24;
const coarseU = Math.min(nu, Math.max(6, Math.ceil(nu / 2))), coarseV = Math.min(nv, Math.max(6, Math.ceil(nv / 2)));
const stride = (step, ratio) => step === 0 ? 0 : Math.max(1, Math.round(step * ratio));
low.addSurface(fn, { ...o, adaptive: void 0, nu: coarseU, nv: coarseV, meshU: stride(o.meshU ?? 6, coarseU / nu), meshV: stride(o.meshV ?? 4, coarseV / nv) });
}
low.segments = this.segments;
low.dots = this.dots;
low.samples = this.samples;
return low;
}
toInteractive(c) {
const m = (0, spatial_model_js_1.packSpatialModel)(this.faces, this.segments, this.dots, c);
if (this.faces.length > 550) {
const low = this.preview();
m.levels = { coarse: (0, spatial_model_js_1.packSpatialModel)(low.faces, this.segments, this.dots, c) };
}
return m;
}
render(c, box, options = {}) {
if (!this.samples.length)
throw Error("Empty 3D scene");
const cam = camera(c), [x, y, w, h] = box;
let cx, cy, s;
if (options.frame) {
const { center, radius } = options.frame;
if (!Array.isArray(center) || center.length !== 3 || !center.every(Number.isFinite) || !Number.isFinite(radius) || radius <= 0)
throw RangeError("Expected finite frame center and positive radius");
[cx, cy] = cam.coordinates(center);
s = Math.min(w, h) / (2 * radius);
}
else {
const ps = this.samples.map(cam.coordinates);
const xs = ps.map(p => p[0]), ys = ps.map(p => p[1]);
const xmin = Math.min(...xs), xmax = Math.max(...xs), ymin = Math.min(...ys), ymax = Math.max(...ys);
cx = (xmin + xmax) / 2;
cy = (ymin + ymax) / 2;
s = Math.min(w / Math.max(1e-9, xmax - xmin), h / Math.max(1e-9, ymax - ymin));
}
const project = (p) => {
const a = cam.coordinates(p);
return [round(x + w / 2 + (a[0] - cx) * s), round(y + h / 2 + (a[1] - cy) * s)];
};
const depth = (p) => dot(p, cam.toward);
const draw = [];
for (const f of this.faces) {
const pts = f.points.map(project), d = pts.map(([x2, y2], i) => (i ? "L" : "M") + x2 + " " + y2).join(" ") + " Z";
const mode = options.material ?? f.material ?? "legacy";
const palette = palettes[f.palette] ?? palettes.blue;
const facing = dot(f.normal, cam.toward) < 0 ? mul(f.normal, -1) : f.normal;
const intensity = 0.36 + 0.64 * Math.max(0, dot(facing, light));
const nodes = [];
if (mode === "legacy") {
const color = palette[Math.min(palette.length - 1, Math.floor(intensity * palette.length))];
nodes.push((0, core_js_1.path)(d, { fill: color, stroke: color, "stroke-width": 0.65, "fill-opacity": f.opacity, "stroke-opacity": f.opacity }));
for (const i of f.edges)
nodes.push((0, core_js_1.line)(...pts[i], ...pts[(i + 1) % 4], { stroke: "#233c49", "stroke-width": 0.6, "stroke-opacity": 0.43 * f.opacity }));
}
else {
const lambert = Math.max(0, dot(facing, light));
const color = tone(f.palette, 0.5 + 0.82 * lambert);
const opacity = Math.max(0, Math.min(1, f.opacity * (options.opacity ?? (mode === "translucent" ? 0.24 : 1))));
if (mode !== "wireframe")
nodes.push((0, core_js_1.path)(d, { fill: color, stroke: mode === "translucent" ? "none" : color, "stroke-width": mode === "translucent" ? 0 : 0.42, "fill-opacity": opacity, "stroke-opacity": opacity, "data-material": mode }));
const meshColor = mode === "shaded" ? "#192d3a" : tone(f.palette, 1.24);
const meshOpacity = options.meshOpacity ?? f.meshOpacity ?? (mode === "shaded" ? 0.48 : mode === "translucent" ? 0.78 : 0.86);
const meshWidth = options.meshWidth ?? f.meshWidth ?? (mode === "shaded" ? 0.62 : 0.87);
for (const i of mode === "shaded" ? f.edges : f.alternateEdges)
nodes.push((0, core_js_1.line)(...pts[i], ...pts[(i + 1) % 4], { stroke: meshColor, "stroke-width": meshWidth, "stroke-opacity": meshOpacity, "data-mesh": "true" }));
}
draw.push({ z: depth(mean(f.points)), nodes });
}
for (const l of this.segments)
draw.push({ z: depth(mean([l.a, l.b])) + l.bias, nodes: [(0, core_js_1.line)(...project(l.a), ...project(l.b), l.attrs)] });
for (const p of this.dots)
draw.push({ z: depth(p.p) + 5e-3, nodes: [(0, core_js_1.circle)(...project(p.p), p.r, p.attrs)] });
draw.sort((a, b) => a.z - b.z);
return { nodes: draw.flatMap((item) => item.nodes), project, scale: s, camera: cam };
}
}
exports.Scene3D = Scene3D;
const torus = (R = 2, r = 0.7) => (u, v) => [(R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v)];
exports.torus = torus;
const sphere = (r = 1) => (u, v) => [r * Math.cos(v) * Math.cos(u), r * Math.cos(v) * Math.sin(u), r * Math.sin(v)];
exports.sphere = sphere;
const mobius = (R = 2, width = 0.7) => (u, v) => [(R + v * width * Math.cos(u / 2)) * Math.cos(u), (R + v * width * Math.cos(u / 2)) * Math.sin(u), v * width * Math.sin(u / 2)];
exports.mobius = mobius;
const trefoil = (t) => [(2 + Math.cos(3 * t)) * Math.cos(2 * t), (2 + Math.cos(3 * t)) * Math.sin(2 * t), Math.sin(3 * t)];
exports.trefoil = trefoil;
const klein = (u, v) => {
const a = 2.2 + Math.cos(u / 2) * Math.sin(v) - Math.sin(u / 2) * Math.sin(2 * v);
return [a * Math.cos(u), a * Math.sin(u), Math.sin(u / 2) * Math.sin(v) + Math.cos(u / 2) * Math.sin(2 * v)];
};
exports.klein = klein;

},{"./core.js":"engine/src/core.js","./spatial-model.js":"engine/src/spatial-model.js"}],
"engine/src/equations.js":[function(loadLocal,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseEquation = parseEquation;
exports.parameterization = parameterization;
const functions = { sin: Math.sin, cos: Math.cos, tan: Math.tan, sinh: Math.sinh, cosh: Math.cosh,
exp: Math.exp, log: Math.log, sqrt: Math.sqrt, abs: Math.abs };
function expression(source, variables = '') {
const tokens = source.match(/\d+\.?\d*|\.\d+|[a-z]+|\S/g) || [];
if (tokens.length > 96)
throw RangeError('Expression exceeds 96 tokens');
let i = 0;
function atom() {
const t = tokens[i++];
if (t === '(' || Object.hasOwn(functions, t)) {
if (t !== '(' && tokens[i++] !== '(')
throw TypeError('Expected ( after ' + t);
const inner = sum();
if (tokens[i++] !== ')')
throw TypeError('Expected closing parenthesis');
return t === '(' ? inner : (a, b) => functions[t](inner(a, b));
}
if (t === 'pi')
return () => Math.PI;
if (t && t.length === 1 && variables.includes(t))
return t === variables[0] ? a => a : (_, b) => b;
if (!Number.isFinite(Number(t)))
throw TypeError('Unexpected term ' + t);
return () => Number(t);
}
function power() {
if (tokens[i] === '-') {
i++;
const f = power();
return (a, b) => -f(a, b);
}
const f = atom();
if (tokens[i] !== '^')
return f;
i++;
const g = power();
return (a, b) => f(a, b) ** g(a, b);
}
function binary(next, ops) {
let f = next();
while (tokens[i] && ops.includes(tokens[i])) {
const op = tokens[i++], left = f, right = next();
f = (a, b) => {
const x = left(a, b), y = right(a, b);
return op === '+' ? x + y : op === '-' ? x - y : op === '*' ? x * y : x / y;
};
}
return f;
}
function sum() { return binary(() => binary(power, '*/'), '+-'); }
const f = sum();
if (i !== tokens.length)
throw TypeError('Unexpected token ' + tokens[i] + ' (use * to multiply)');
return f;
}
function parseEquation(source) {
const head = /^(surface|curve3|torus|sphere)\(/.exec(source);
if (!head || source.length > 1024)
throw TypeError('Expected a spatial expression up to 1024 characters');
const kind = head[1], lines = [];
const camera = { azimuth: -.92, elevation: .42 };
let material, view = false, model;
const parts = source.split(/\.(?=[a-z])/);
const args = parts.shift().slice(head[0].length);
const number = t => {
const n = expression(t)();
if (!Number.isFinite(n) || Math.abs(n) > 1000)
throw RangeError('Expected a finite value within ±1000');
return n;
};
const range = (a, b) => {
const pair = [number(a), number(b)];
if (pair[1] - pair[0] < 1e-5)
throw RangeError('Expected increasing domain bounds');
return pair;
};
const body = args.trimEnd().slice(0, -1);
if (!args.trimEnd().endsWith(')'))
throw TypeError('Expected closing parenthesis');
const fields = body.split(',').map(s => s.trim());
const [a, b, c, d, e, f, g] = fields;
const n = fields.length;
const full = [0, 2 * Math.PI];
if (kind === 'surface' && (n === 1 || n === 3 || n === 5)) {
const u = n === 1 ? [-2, 2] : range(b, c);
model = { coords: ['x', 'y', a], vars: 'xy', u, v: n === 5 ? range(d, e) : u };
}
else if (kind === 'surface' && n === 7)
model = { coords: [a, b, c], vars: 'uv', u: range(d, e), v: range(f, g) };
else if (kind === 'curve3' && (n === 3 || n === 5))
model = { coords: [a, b, c], vars: 't', u: n === 3 ? full : range(d, e) };
else if (kind === 'torus' && n === 2) {
const R = number(a), r = number(b);
if (!(R > r && r > 0))
throw RangeError('Expected major radius > minor radius > 0');
model = { radii: [R, r], u: full, v: full };
}
else if (kind === 'sphere' && n === 1) {
const radius = number(a);
if (radius <= 0)
throw RangeError('Expected positive radius');
model = { radii: [radius], u: full, v: [-Math.PI / 2, Math.PI / 2] };
}
else
throw TypeError('Invalid arguments for ' + kind);
for (const s of parts) {
const m = /^([a-z]+)(?:\((.*)\))?$/.exec(s.trim());
if (!m)
throw TypeError('Invalid modifier');
const [, name, raw] = m;
if (name === 'view' && !view && raw?.split(',').length === 2) {
const [az, el] = raw.split(',').map(number);
camera.azimuth = az * Math.PI / 180;
camera.elevation = el * Math.PI / 180;
view = true;
}
else if (model.v && ['u', 'v'].includes(name) && raw && lines.length < 8) {
const at = number(raw), [lo, hi] = model[name];
if (at < lo || at > hi)
throw RangeError('Parameter line outside domain');
lines.push([name, at]);
}
else if (model.v && ['wireframe', 'shaded', 'translucent'].includes(name) && raw === undefined && !material)
material = name;
else
throw TypeError('Unsupported or duplicate modifier ' + name);
}
return { geometry: { kind, ...model, lines }, camera, zoom: 1, material: material || (lines.length || model.radii ? 'translucent' : 'shaded') };
}
function parameterization(model) {
if (model.radii)
return;
const functions = model.coords.map(s => expression(s, model.vars));
return (a, b) => functions.map(f => {
const value = f(a, b);
if (!Number.isFinite(value) || Math.abs(value) > 1e5)
throw RangeError('Undefined or excessive coordinate in the selected domain');
return value;
});
}

},{}],
"engine/src/equation-scene.js":[function(loadLocal,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderer = renderer;
const geometry3d_js_1 = loadLocal("./geometry3d.js");
const core_js_1 = loadLocal("./core.js");
const equations_js_1 = loadLocal("./equations.js");
function renderer() {
let previous, scene;
function build(model) {
const { kind, radii, u, v, lines } = model;
const fn = radii ? (kind === 'sphere' ? geometry3d_js_1.sphere : geometry3d_js_1.torus)(...radii) : (0, equations_js_1.parameterization)(model);
const mesh = new geometry3d_js_1.Scene3D(), tracks = [];
function track(fn, domain, color, visible) {
const points = (0, geometry3d_js_1.linspace)(...domain, 240).map(fn);
if (visible)
mesh.addPolyline(points, { stroke: color, 'stroke-width': 2.6 }, .002);
tracks.push({ points, color });
}
if (v) {
mesh.addSurface(fn, { u, v, nu: radii ? 60 : 36, nv: radii ? 32 : 24, meshU: 5, meshV: 4, palette: 'blue' });
if (!mesh.faces.length)
throw RangeError('Degenerate surface');
for (const [axis, value] of lines) {
if (axis === 'u')
track(t => fn(value, t), v, '#ce934e', true);
else
track(t => fn(t, value), u, '#459d94', true);
}
if (!lines.length)
track(t => fn(t, (v[0] + v[1]) / 2), u, '#ce934e', false);
}
else
track(fn, u, '#528ebc', true);
const center = [0, 1, 2].map(i => {
const values = mesh.samples.map(p => p[i]);
return (Math.min(...values) + Math.max(...values)) / 2;
});
const radius = Math.max(...mesh.samples.map(p => Math.hypot(...p.map((x, i) => x - center[i]))));
if (radius < 1e-6)
throw RangeError('Degenerate geometry');
return { mesh, frame: { center, radius }, tracks };
}
function draw(id, state) {
const key = JSON.stringify(state.geometry);
if (key !== previous) {
scene = build(state.geometry);
previous = key;
}
const { mesh, frame, tracks } = scene;
const size = 264 * state.zoom;
const result = mesh.render(state.camera, [260 - size / 2, 150 - size / 2, size, size], { material: state.material, frame });
if (state.tracks)
for (const { points, color } of tracks)
state.tracks.push({ points: points.map(result.project), color });
return (0, core_js_1.renderDiagram)({ viewBox: [0, 0, 520, 300], title: id, attrs: { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, children: result.nodes });
}
draw.parse = equations_js_1.parseEquation;
return draw;
}

},{"./geometry3d.js":"engine/src/geometry3d.js","./core.js":"engine/src/core.js","./equations.js":"engine/src/equations.js"}]
};
const __cache=Object.create(null);function __load(id){if(id.startsWith('node:')){throw Error('Node module in browser')}if(__cache[id])return __cache[id].exports;const [factory,deps]=__modules[id]??[];if(!factory)throw Error('Missing module '+id);const m=__cache[id]={exports:{}};factory(s=>{if(!Object.hasOwn(deps,s))throw Error('Unknown import '+s);return __load(deps[s])},m,m.exports);return m.exports;}

return __load("engine/src/equation-scene.js").renderer();
};
