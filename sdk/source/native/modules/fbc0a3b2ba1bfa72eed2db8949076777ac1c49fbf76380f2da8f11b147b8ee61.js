function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RightAngle = RightAngle;
exports.AngleMark = AngleMark;
exports.SegmentMark = SegmentMark;
exports.triangleGeometry = triangleGeometry;
exports.TriangleStudy = TriangleStudy;
exports.riemannData = riemannData;
exports.RiemannRectangles = RiemannRectangles;
exports.RiemannStudy = RiemannStudy;
exports.SecantStudy = SecantStudy;
exports.projectionData = projectionData;
exports.VectorProjectionStudy = VectorProjectionStudy;
exports.binomialMass = binomialMass;
exports.BinomialStudy = BinomialStudy;
exports.paraboloidIntersection = paraboloidIntersection;
exports.ParaboloidSectionStudy = ParaboloidSectionStudy;
exports.LinearMapStudy = LinearMapStudy;
const planar_mjs_1 = require("./planar.mjs");
const placement_mjs_1 = require("./placement.mjs");
const spatial_mjs_1 = require("./spatial.mjs");
const compose_mjs_1 = require("./compose.mjs");
const core_js_1 = require("../engine/src/core.js");
const geometry_js_1 = require("../engine/src/geometry.js");
const geometry3d_js_1 = require("../engine/src/geometry3d.js");
const mathjax_js_1 = require("../engine/src/mathjax.js");
const objects_mjs_1 = require("../interactive/objects.mjs");
const TAU = 2 * Math.PI;
const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map(v => v * s), dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const norm = a => Math.hypot(...a), unit = a => { const n = norm(a); if (n < 1e-10)
throw Error('Zero-length direction'); return mul(a, 1 / n); };
const cross = (a, b) => a[0] * b[1] - a[1] * b[0];
const midpoint = (a, b) => mul(add(a, b), .5);
const r = n => +n.toFixed(5);
const tex = n => String(r(n));
function finite(n, name, min = -1e5, max = 1e5) { if (!Number.isFinite(n) || n < min || n > max)
throw RangeError('Invalid '+ name); return n; }
function pair(v) { if (!Array.isArray(v) || v.length !== 2)
throw Error('Expected two coordinates'); return v.map(n => finite(n, 'coordinate')); }
function interval(v) { const [a, b] = pair(v); if (a >= b)
throw Error('Expected increasing interval'); return [a, b]; }
function integer(n, min, max) { if (!Number.isInteger(n) || n < min || n > max)
throw RangeError(`Expected integer from ${min} to ${max}`); return n; }
const ink = { stroke: 'currentColor', 'stroke-width': 1.45, fill: 'none'};
const accent = planar_mjs_1.palette2D.blue, guide = planar_mjs_1.palette2D.dash;
function labelColor(c) { return { color: c.stroke ?? 'currentColor', stroke: 'none'}; }
function equalViewport(points, { left = 55, top = 67, width = 410, height = 190 } = {}) {
const xs = points.map(v => v[0]), ys = points.map(v => v[1]), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...ys), d = Math.max(...ys);
const s = Math.min(width / Math.max(.001, b - a), height / Math.max(.001, d - c));
const center = [(a + b) / 2, (c + d) / 2];
return { scale: s,
project: ([x, y]) => [left + width / 2 + (x - center[0]) * s, top + height / 2 - (y - center[1]) * s],
unproject: ([x, y]) => [center[0] + (x - left - width / 2) / s, center[1] - (y - top - height / 2) / s] };
}
function movingLabel(text, at, size = 16, attrs = {}) {
const node = (0, planar_mjs_1.MathLabel)(text, ...at, size, attrs);
node[placement_mjs_1.anchor] = at;
return node;
}
function centroidLabel(center, vertices, midpoints) {
const rays = [...vertices, ...midpoints].map(([x, y]) => Math.atan2(y - center[1], x - center[0])).sort((a, b) => a - b);
rays.push(rays[0] + TAU);
const distances = vertices.map((a, i) => {
const u = unit(sub(vertices[(i + 1) % 3], a));
return pos => Math.abs(cross(u, sub(pos, a)));
});
let best = -Infinity, position;
for (let i = 1; i < rays.length; i++) {
const width = rays[i] - rays[i - 1], middle = rays[i] - width / 2;
const direction = [Math.cos(middle), Math.sin(middle)];
for (const radius of [16, 22, 28]) {
const pos = add(center, mul(direction, radius));
const score = width - radius * .02 - (vertices.some(v => norm(sub(pos, v)) < 15) ? 4 : 0)
- (distances.some(distance => distance(pos) < 8) ? 3 : 0);
if (score > best + 1e-8) {
best = score;
position = pos;
}
}
}
return fitLabel('G', add(position, [0, 5]), 15, labelColor(planar_mjs_1.palette2D.orange));
}
function fitLabel(text, at, size = 16, attrs = {}) { const m = (0, mathjax_js_1.renderMath)(text, false); const x = Math.min(506 - m.width * size / 2, Math.max(14 + m.width * size / 2, at[0])); const y = Math.min(286 - m.depth * size, Math.max(51 + m.height * size, at[1])); return (0, planar_mjs_1.MathLabel)(text, x, y, size, attrs); }
function RightAngle(vertex, a, b, { size = 10, attrs = ink } = {}) {
const u = unit(sub(pair(a), pair(vertex))), v = unit(sub(pair(b), vertex));
if (Math.abs(dot(u, v)) > 1e-5)
throw Error('RightAngle requires perpendicular directions');
const A = add(vertex, mul(u, size)), B = add(vertex, mul(v, size));
return (0, geometry_js_1.polyline)([A, add(A, mul(v, size)), B], false, attrs);
}
function AngleMark(vertex, a, b, { radius = 22, attrs = planar_mjs_1.palette2D.orange } = {}) {
vertex = pair(vertex);
a = pair(a);
b = pair(b);
finite(radius, 'radius', 1, 100);
const u = unit(sub(a, vertex)), v = unit(sub(b, vertex));
const start = Math.atan2(u[1], u[0]), theta = Math.atan2(cross(u, v), dot(u, v));
return (0, geometry_js_1.polyline)(Array.from({ length: 41 }, (_, i) => add(vertex, mul([Math.cos(start + theta * i / 40), Math.sin(start + theta * i / 40)], radius))), false, attrs);
}
function SegmentMark(a, b, { size = 6, count = 1, attrs = ink } = {}) {
const u = unit(sub(pair(b), pair(a))), v = [-u[1], u[0]], m = midpoint(a, b);
integer(count, 1, 3);
return (0, core_js_1.group)(Array.from({ length: count }, (_, i) => { const c = add(m, mul(u, 4 * (i - (count - 1) / 2))); return (0, core_js_1.line)(...add(c, mul(v, -size / 2)), ...add(c, mul(v, size / 2)), attrs); }));
}
function triangleGeometry(A, B, C) {
A = pair(A);
B = pair(B);
C = pair(C);
const area = cross(sub(B, A), sub(C, A));
if (Math.abs(area) < 1e-7)
throw Error('Triangle must not be degenerate');
const vertices = [A, B, C], feet = vertices.map((a, i) => { const b = vertices[(i + 1) % 3], c = vertices[(i + 2) % 3], u = sub(c, b); return add(b, mul(u, dot(sub(a, b), u) / dot(u, u))); });
const midpoints = vertices.map((_, i) => midpoint(vertices[(i + 1) % 3], vertices[(i + 2) % 3]));
const centroid = mul(vertices.reduce(add), 1 / 3);
return { vertices, feet, midpoints, centroid, area: Math.abs(area) / 2 };
}
function TriangleStudy({ A = [0, 0], B = [4, 0], C, apexX = 1.3, apexY = 2.8, construction = 'medians', interactive = false } = {}) {
if (!['medians', 'altitudes', 'angles'].includes(construction))
throw Error('Unknown construction');
const g = triangleGeometry(A, B, C ?? [apexX, apexY]), targets = construction === 'medians'? g.midpoints : g.feet;
const alt = construction === 'altitudes';
const { project: P, unproject } = interactive
? equalViewport([[-1.5, alt ? -2 : 0], [5.5, 4.5]], { top: 72, height: alt ? 204 : 190 })
: equalViewport([...g.vertices, ...(alt ? g.feet : [])], { top: 72, height: 177 });
const V = g.vertices.map(P), T = targets.map(P), center = P(g.centroid);
const names = ['A', 'B', 'C'];
const scene = (0, planar_mjs_1.Figure2D)({ id: 'triangle-study', title: 'Triangle '+ construction, formula: construction === 'medians'? 'G=\\frac{A+B+C}{3}': construction === 'altitudes'? 'AH_A\\perp BC': '\\widehat A+\\widehat B+\\widehat C=\\pi'}, () => {
const nodes = [(0, geometry_js_1.polyline)(V, true, ink)];
if (construction === 'angles')
V.forEach((v, i) => {
const b = V[(i + 1) % 3], c = V[(i + 2) % 3];
const radius = interactive ? Math.min(17, .4 * norm(sub(v, b)), .4 * norm(sub(v, c))) : 17;
nodes.push(AngleMark(v, b, c, { radius, attrs: i === 0 ? planar_mjs_1.palette2D.orange : i === 1 ? planar_mjs_1.palette2D.blue : planar_mjs_1.palette2D.green }));
});
else
V.forEach((v, i) => {
const t = T[i], b = V[(i + 1) % 3], c = V[(i + 2) % 3];
if (construction === 'altitudes') {
const u = sub(c, b), s = dot(sub(t, b), u) / dot(u, u);
if (s < 0 || s > 1)
nodes.push((0, core_js_1.line)(...t, ...(s < 0 ? b : c), guide));
if (norm(sub(v, t)) > 1e-6)
nodes.push(RightAngle(t, v, norm(sub(b, t)) > 1e-6 ? b : c, { size: 9, attrs: { ...guide, 'stroke-dasharray': null } }));
}
nodes.push((0, core_js_1.line)(...v, ...t, i === 0 ? planar_mjs_1.palette2D.orange : { ...planar_mjs_1.palette2D.blue, 'stroke-width': 1.5, 'stroke-opacity': .8 }), (0, planar_mjs_1.Point)(t, 2.2));
});
if (construction === 'medians')
nodes.push((0, planar_mjs_1.Point)(center, 3.8, { fill: planar_mjs_1.palette2D.orange.stroke, stroke: 'none'}), interactive ?
centroidLabel(center, V, T) : fitLabel('G', add(center, [12, -10]), 16, labelColor(planar_mjs_1.palette2D.orange)));
V.forEach((v, i) => { const off = mul(unit(sub(v, center)), 17); nodes.push((0, planar_mjs_1.Point)(v, 2.8), interactive ? movingLabel(names[i], v) : fitLabel(names[i], add(v, add(off, [0, 4])))); });
return nodes;
});
if (interactive) {
(0, placement_mjs_1.placeLabels)(scene.children, V.map((v, i) => (0, core_js_1.line)(...v, ...V[(i + 1) % 3])));
scene.handles = [{ parameter: 'apexX', parameters: ['apexX', 'apexY'], at: V[2], fromPoint: unproject }];
}
return scene;
}
function riemannData(f, [a, b], n, method = 'midpoint') {
[a, b] = interval([a, b]);
integer(n, 1, 60);
if (typeof f !== 'function')
throw Error('Expected a JS function');
const weight = { left: 0, midpoint: .5, right: 1 }[method];
if (weight === undefined)
throw Error('Unknown Riemann rule');
const dx = (b - a) / n, rectangles = Array.from({ length: n }, (_, i) => { const x = a + i * dx; return { a: x, b: i === n - 1 ? b : x + dx, height: finite(f(x + weight * dx), 'function sample') }; });
return { rectangles, sum: rectangles.reduce((s, q) => s + (q.b - q.a) * q.height, 0), dx };
}
function RiemannRectangles(g, f, domain, n, method = 'midpoint') {
const d = riemannData(f, domain, n, method);
return d.rectangles.map(q => { const [x, y] = g.p([q.a, Math.max(q.height, 0)]), [X, Y] = g.p([q.b, Math.min(q.height, 0)]); return (0, core_js_1.rect)(x, y, X - x, Y - y, { ...planar_mjs_1.palette2D.shade, stroke: planar_mjs_1.palette2D.blue.stroke, 'stroke-width': .85, 'stroke-opacity': .9 }); });
}
function RiemannStudy({ n = 8, method = 'midpoint', f = x => x * x, domain = [0, 2], formula = 'f(x)=x^2', x, y } = {}) {
const [a, b] = interval(domain), d = riemannData(f, domain, n, method);
const ys = Array.from({ length: 201 }, (_, i) => finite(f(a + (b - a) * i / 200), 'function sample'));
const ymin = Math.min(0, ...ys), ymax = Math.max(0, ...ys), span = Math.max(ymax - ymin, .1);
x = x ?? [a - .08 * (b - a), b + .1 * (b - a)];
y = y ?? [ymin - .1 * span, ymax + .13 * span];
const step = Math.max(.1, 10 ** Math.floor(Math.log10(Math.max(x[1] - x[0], y[1] - y[0]))));
const scene = (0, planar_mjs_1.Plot2D)({ id: 'riemann-study', title: 'Riemann sums', formula, x, y, step }, g => [...RiemannRectangles(g, f, domain, n, method), g.curve(f, domain, planar_mjs_1.palette2D.orange, 200)]);
scene.children.push((0, planar_mjs_1.MathLabel)(`S_{${n}}\\approx ${tex(d.sum)}`, 260, 294, 16, labelColor(planar_mjs_1.palette2D.blue)));
scene.description = 'Equal-width '+ method + ' rectangles. The signed sum is '+ tex(d.sum) + '.';
return scene;
}
function SecantStudy({ a = .7, h = .8, f = x => x * x, derivative = x => 2 * x, formula = 'f(x)=x^2'} = {}) {
finite(a, 'a', -3, 3);
finite(h, 'h', -3, 3);
if (Math.abs(h) < 1e-6)
throw Error('Nonzero h required');
const A = [a, finite(f(a), 'f(a)')], B = [a + h, finite(f(a + h), 'f(a+h)')], slope = (B[1] - A[1]) / h, m = finite(derivative(a), 'slope');
const xmin = Math.min(a - 1, a + h - .5), xmax = Math.max(a + 1, a + h + .5), xs = [xmin, xmax];
const s = x => A[1] + slope * (x - a), t = x => A[1] + m * (x - a);
const vals = Array.from({ length: 100 }, (_, i) => f(xmin + (xmax - xmin) * i / 99));
const ymin = Math.min(0, ...vals, s(xmin), s(xmax), t(xmin), t(xmax)), ymax = Math.max(0, ...vals, s(xmin), s(xmax), t(xmin), t(xmax));
const span = Math.max(.1, ymax - ymin);
const scene = (0, planar_mjs_1.Plot2D)({ id: 'secant-study', title: 'Secant and tangent', formula, x: xs, y: [ymin - .1 * span, ymax + .1 * span], step: Math.max(.1, 10 ** Math.floor(Math.log10(span))) }, g => [
g.curve(f, xs, planar_mjs_1.palette2D.blue), g.curve(s, xs, planar_mjs_1.palette2D.orange), g.curve(t, xs, { ...planar_mjs_1.palette2D.green, 'stroke-dasharray': '5 3'}), g.point(A), g.point(B),
g.label('P', A, { dx: h > 0 ? -14 : 14, dy: -10 }), g.label('Q', B, { dx: h > 0 ? 14 : -14, dy: -10 })
]);
scene.children.push((0, planar_mjs_1.MathLabel)(`m_{PQ}\\approx ${tex(slope)},\\quad f'(a)\\approx ${tex(m)}`, 260, 294, 15));
return scene;
}
function projectionData(v, u) { v = pair(v); u = pair(u); const d = dot(u, u); if (d < 1e-12)
throw Error('Nonzero projection direction required'); const parallel = mul(u, dot(v, u) / d); return { parallel, perpendicular: sub(v, parallel) }; }
function VectorProjectionStudy({ v, u, vectorX = 2.5, vectorY = 2, angle = .32, interactive = false } = {}) {
v = v ?? [vectorX, vectorY];
v = pair(v);
finite(angle, 'angle', -Math.PI, Math.PI);
u = u ?? [Math.cos(angle), Math.sin(angle)];
const { parallel: w, perpendicular: e } = projectionData(v, u);
const d = unit(u), L = interactive ? 1 / Math.hypot(d[0] / 7, d[1] / 3.6) : Math.max(2.4, norm(v) * 1.13);
const ends = [mul(d, interactive ? -L : -L * .53), mul(d, L)];
const { project: P, unproject } = interactive
? equalViewport([[-7, -3.6], [7, 3.6]], { left: 50, width: 420, top: 62, height: 216 })
: equalViewport([[0, 0], v, w, ...ends], { top: 72, height: 180 });
const O = P([0, 0]), V = P(v), W = P(w);
const scene = (0, planar_mjs_1.Figure2D)({ id: 'vector-projection-study', title: 'Orthogonal projection onto a line', formula: 'p=\\frac{\\langle v,u\\rangle}{\\langle u,u\\rangle}u'}, marker => {
if (interactive) {
const nodes = [(0, core_js_1.line)(...P(ends[0]), ...P(ends[1]), { ...guide, 'stroke-dasharray': null }), (0, planar_mjs_1.Point)(O, 2.8), (0, planar_mjs_1.Point)(W, 2.8)];
const hasV = norm(v) > 1e-7, hasP = norm(w) > 1e-7, hasE = norm(e) > 1e-7;
if (hasV)
nodes.push((0, geometry_js_1.arrow)(O, V, marker, planar_mjs_1.palette2D.blue));
if (hasP && hasE)
nodes.push((0, geometry_js_1.arrow)(O, W, marker, planar_mjs_1.palette2D.green));
if (hasE) {
nodes.push((0, core_js_1.line)(...W, ...V, { ...planar_mjs_1.palette2D.orange, 'stroke-dasharray': '4 3'}));
const size = Math.min(9, norm(sub(V, W)) * .55);
if (size >= 2)
nodes.push(RightAngle(W, V, hasP ? O : P(add(w, d)), { size, attrs: { ...guide, 'stroke-dasharray': null } }));
nodes.push(movingLabel(hasP ? 'p': 'p=0', midpoint(O, W), 16, labelColor(planar_mjs_1.palette2D.green)));
}
nodes.push(movingLabel(!hasV ? 'v=p=0': hasE ? 'v': 'v=p', V, 17, labelColor(planar_mjs_1.palette2D.blue)), movingLabel('D=\\mathbb Ru', P(ends[1]), 15));
return nodes;
}
const nodes = [(0, core_js_1.line)(...P(ends[0]), ...P(ends[1]), { ...guide, 'stroke-dasharray': null }), (0, planar_mjs_1.Point)(O, 2.8), (0, planar_mjs_1.Point)(W, 2.8),
(0, geometry_js_1.arrow)(O, V, marker, planar_mjs_1.palette2D.blue), (0, core_js_1.line)(...W, ...V, { ...planar_mjs_1.palette2D.orange, 'stroke-dasharray': '4 3'})];
if (norm(w) > 1e-7)
nodes.push((0, geometry_js_1.arrow)(O, W, marker, planar_mjs_1.palette2D.green), fitLabel('p', add(midpoint(O, W), [0, 21]), 16, labelColor(planar_mjs_1.palette2D.green)));
if (norm(e) > 1e-7)
nodes.push(RightAngle(W, V, P(add(w, d)), { size: 10, attrs: { ...guide, 'stroke-dasharray': null } }));
nodes.push(fitLabel('v', add(V, [0, -11]), 17, labelColor(planar_mjs_1.palette2D.blue)), fitLabel('D=\\mathbb Ru', add(P(ends[1]), [0, 18]), 15));
return nodes;
});
if (interactive) {
(0, placement_mjs_1.placeLabels)(scene.children, []);
scene.handles = [
{ parameter: 'vectorX', parameters: ['vectorX', 'vectorY'], at: V, fromPoint: unproject },
{ parameter: 'angle', at: P(ends[1]), fromPoint: point => {
const [x, y] = unproject(point);
return Math.hypot(x, y) < 1e-8 ? angle : Math.atan2(y, x);
} }
];
scene.objects = [
...(norm(v) > 1e-7 ? [(0, objects_mjs_1.interactionObject)('vector', [O, V], { drag: 'vectorX', label: 'Drag the vector to change its two coordinates'})] : []),
(0, objects_mjs_1.interactionObject)('direction', [O, P(ends[1])], { drag: 'angle', grab: 'nearest', label: 'Drag the line to change its direction'}),
...(norm(e) > 1e-7 ? [(0, objects_mjs_1.interactionObject)('residual', [W, V], { label: 'Perpendicular residual: orthogonal to the projection line'})] : [])
];
}
return scene;
}
function binomialMass(n, p0) {
integer(n, 1, 40);
finite(p0, 'p', 0, 1);
if (p0 === 0 || p0 === 1)
return Array.from({ length: n + 1 }, (_, k) => k === (p0 === 0 ? 0 : n) ? 1 : 0);
let choose = 1;
return Array.from({ length: n + 1 }, (_, k) => { if (k)
choose *= (n - k + 1) / k; return choose * p0 ** k * (1 - p0) ** (n - k); });
}
function BinomialStudy({ n = 12, probability = .45, highlight = Math.min(6, n) } = {}) {
const masses = binomialMass(n, probability);
integer(highlight, 0, n);
const peak = Math.max(...masses), ystep = peak > .45 ? .2 : peak > .18 ? .1 : .05;
const scene = (0, planar_mjs_1.Plot2D)({ id: 'binomial-study', title: 'Binomial distribution', formula: `X\\sim\\mathcal B(${n},${tex(probability)})`, x: [-.7, n + .75], y: [-.025, peak * 1.14], step: Math.max(1, Math.ceil(n / 10)) }, g => [...Array.from({ length: Math.floor(peak * 1.14 / ystep) }, (_, i) => { const y = (i + 1) * ystep; return [g.guide([-.7, y], [n + .75, y], planar_mjs_1.palette2D.faint), (0, planar_mjs_1.MathLabel)(tex(y), 25, g.p([0, y])[1] + 3, 10)]; }).flat(), ...masses.flatMap((m, k) => {
const [x, y] = g.p([k - .35, m]), [X, Y] = g.p([k + .35, 0]);
const a = k === highlight ? planar_mjs_1.palette2D.orange.stroke : planar_mjs_1.palette2D.blue.stroke;
return [(0, core_js_1.rect)(x, y, X - x, Y - y, { fill: a, 'fill-opacity': k === highlight ? .62 : .35, stroke: a, 'stroke-width': 1 }), ...(n <= 16 || k % 2 === 0 ? [g.label(String(k), [k, 0], { dx: 0, dy: 14, fontSize: 11 })] : [])];
})]);
scene.children.push((0, planar_mjs_1.MathLabel)(`\\mathbb P(X=${highlight})\\approx ${tex(masses[highlight])}`, 260, 294, 16, labelColor(planar_mjs_1.palette2D.orange)));
return scene;
}
function paraboloidIntersection(a, b, c) {
finite(a, 'a', -2, 2);
finite(b, 'b', -2, 2);
finite(c, 'c', -1, 2);
const center = [a / 2, b / 2], r2 = c + (a * a + b * b) / 4;
if (r2 <= 1e-8)
throw Error('Plane must cut the paraboloid in a nondegenerate ellipse');
const radius = Math.sqrt(r2);
const xy = t => [center[0] + radius * Math.cos(t), center[1] + radius * Math.sin(t)];
return { center, radius, xy, curve: t => { const [x, y] = xy(t); return [x, y, x * x + y * y]; } };
}
function ParaboloidSectionStudy({ a = .8, b = .35, c = .75, layout = 'row', azimuth = -2.3, elevation = .55 } = {}) {
const I = paraboloidIntersection(a, b, c);
if (!['row', 'stack'].includes(layout))
throw Error('Expected row or stack');
const R = norm(I.center) + I.radius + .15, scene = new geometry3d_js_1.Scene3D(), [cx, cy] = I.center;
(0, spatial_mjs_1.Surface)((u, v) => [u * Math.cos(v), u * Math.sin(v), u * u], { u: [0, R], v: [0, TAU], nu: 26, nv: 64, meshU: 5, meshV: 8, palette: 'blue', opacity: .93 }, scene);
(0, spatial_mjs_1.Surface)((u, v) => [u, v, a * u + b * v + c], { u: [cx - I.radius * 1.12, cx + I.radius * 1.12], v: [cy - I.radius * 1.12, cy + I.radius * 1.12], nu: 18, nv: 18, meshU: 6, meshV: 6, palette: 'gold', opacity: .24 }, scene);
const gold = { stroke: '#ce934e', 'stroke-width': 2.65 };
scene.addCurve(I.curve, { domain: [0, TAU], segments: 180, attrs: gold, bias: .018 });
scene.addCurve(t => [...I.xy(t), 0], { domain: [0, TAU], segments: 180, attrs: { ...gold, 'stroke-width': 1.6 }, bias: .01 });
for (const t of [0, Math.PI / 2, Math.PI, 3 * Math.PI / 2])
scene.addSegment(I.curve(t), [...I.xy(t), 0], { stroke: 'currentColor', 'stroke-opacity': .43, 'stroke-dasharray': '4 4', 'stroke-width': .9 });
const left = (0, spatial_mjs_1.SpatialFigure)(scene, { id: 'paraboloid-section', title: 'Paraboloid and inclined plane', formula: 'z=x^2+y^2,\\quad z=ax+by+c', azimuth, elevation, triad: false, overlay: ({ camera }) => (0, spatial_mjs_1.OrientationTriad)(camera, 'section', [82, 262]), material: 'translucent'});
const right = (0, planar_mjs_1.Figure2D)({ id: 'section-projection', title: 'Orthogonal projection onto xy', formula: '(x-a/2)^2+(y-b/2)^2=r^2'}, marker => {
const center = [260, 158], scale = 89 / I.radius, P = ([x, y]) => add(center, mul([x - I.center[0], -(y - I.center[1])], scale));
const O = P([0, 0]);
const nodes = [(0, core_js_1.circle)(...center, 89, { stroke: gold.stroke, 'stroke-width': 2.2, fill: gold.stroke, 'fill-opacity': .13 }), (0, planar_mjs_1.Point)(center, 3), (0, planar_mjs_1.MathLabel)(norm(I.center) < 1e-8 ? 'C=O': 'C', center[0] - 11, center[1] - 10, 15)];
if (O[0] > 82 && O[0] < 438 && O[1] > 62 && O[1] < 259) {
nodes.unshift((0, geometry_js_1.arrow)([79, O[1]], [441, O[1]], marker, planar_mjs_1.palette2D.axis), (0, geometry_js_1.arrow)([O[0], 264], [O[0], 61], marker, planar_mjs_1.palette2D.axis));
nodes.push((0, planar_mjs_1.MathLabel)('x', 450, O[1] + 10, 13), (0, planar_mjs_1.MathLabel)('y', O[0] - 9, 62, 13));
if (norm(I.center) >= 1e-8)
nodes.push((0, planar_mjs_1.Point)(O, 2), (0, planar_mjs_1.MathLabel)('O', O[0] - 10, O[1] + 16, 14));
}
const tip = add(center, [89 * Math.cos(.42), -89 * Math.sin(.42)]);
nodes.push((0, core_js_1.line)(...center, ...tip, ink), (0, planar_mjs_1.MathLabel)('r', ...add(midpoint(center, tip), [0, -8]), 16));
nodes.push((0, planar_mjs_1.MathLabel)('r^2=c+(a^2+b^2)/4', 260, 291, 16));
return nodes;
});
return (layout === 'row'? compose_mjs_1.Row : compose_mjs_1.Stack)([left, right], { title: 'Paraboloid section and its projection', description: `Plane z = ${tex(a)}x + ${tex(b)}y + ${tex(c)}; projected radius is ${tex(I.radius)}.`, gap: layout === 'stack'? 12 : 0, crops: [[43, 0, 434, 300], [57, 0, 420, 300]] });
}
function LinearMapStudy({ matrix, a = 1, b = .7, c = .2, d = 1, layout = 'row', interactive = false } = {}) {
matrix = matrix ?? [[a, b], [c, d]];
if (!Array.isArray(matrix) || matrix.length !== 2)
throw Error('Expected a 2 by 2 matrix');
matrix = matrix.map(pair);
if (!['row', 'stack'].includes(layout))
throw Error('Expected row or stack');
const T = v => (0, geometry_js_1.transform)(matrix, v), identity = v => v, corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const bound = interactive ? 4.15 : Math.max(1.3, ...corners.flatMap(v => T(v).map(Math.abs))) * 1.12;
function panel(f, after) {
const handles = [];
const scene = (0, planar_mjs_1.Plot2D)({ id: after ? 'linear-image': 'linear-source', title: after ? 'Image lattice': 'Original lattice', formula: after ? 'T(e_1),\\ T(e_2)': 'e_1,\\ e_2', x: [-bound, bound], y: [-bound, bound], units: [102 / bound, 102 / bound], origin: [260, 165], step: 1 }, g => {
const nodes = [];
for (let k = -2; k <= 2; k++) {
const t = k / 2;
nodes.push(g.guide(f([t, -1]), f([t, 1]), { ...planar_mjs_1.palette2D.faint, 'stroke-opacity': .65 }), g.guide(f([-1, t]), f([1, t]), { ...planar_mjs_1.palette2D.faint, 'stroke-opacity': .65 }));
}
for (const [v, col, name, parameters] of [[[1, 0], planar_mjs_1.palette2D.blue, after ? 'T(e_1)': 'e_1', ['a', 'c']], [[0, 1], planar_mjs_1.palette2D.orange, after ? 'T(e_2)': 'e_2', ['b', 'd']]]) {
const w = f(v);
if (norm(w) > 1e-8)
nodes.push(g.vector([0, 0], w, col));
else
nodes.push(g.point([0, 0], 3));
if (interactive) {
if (after)
handles.push({ parameter: parameters[0], parameters, at: g.p(w), fromPoint: g.unproject });
nodes.push(movingLabel(name, g.p(w), 14, labelColor(col)));
}
else
nodes.push(g.label(name, w, { dx: 14, dy: col === planar_mjs_1.palette2D.blue ? -11 : 13, fontSize: 14, attrs: labelColor(col) }));
}
return nodes;
});
if (handles.length)
scene.handles = handles;
return scene;
}
return (layout === 'row'? compose_mjs_1.Row : compose_mjs_1.Stack)([panel(identity, false), panel(T, true)], { title: 'Linear map of the coordinate lattice', description: 'The same grid and basis vectors before and after applying the matrix.', interactive, gap: 0, crops: [[98, 0, 324, 300], [98, 0, 324, 300]] });
}

}
