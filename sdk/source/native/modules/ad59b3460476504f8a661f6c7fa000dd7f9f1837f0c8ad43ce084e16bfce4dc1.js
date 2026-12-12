function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.anchor = void 0;
exports.centered = centered;
exports.checkLabels = checkLabels;
exports.placeLabels = placeLabels;
const mathjax_js_1 = require("../engine/src/mathjax.js");
const core_js_1 = require("../engine/src/core.js");
function metrics(node) {
const { width, height, depth } = (0, mathjax_js_1.renderMath)(node.tex, node.display);
const size = node.fontSize ?? 16;
return [width * size, (height + depth) * size, (height - depth) * size / 2];
}
function centered(tex, x, y, size = 18, attrs = {}) {
const n = (0, core_js_1.label)(tex, x, y, { fontSize: size, attrs });
n.y += metrics(n)[2];
return n;
}
function box(node) {
const [w, h, rise] = metrics(node);
const left = node.x - w * ({ start: 0, middle: 0.5, end: 1 }[node.anchor ?? 'middle']);
return [left, node.y - rise - h / 2, left + w, node.y - rise + h / 2];
}
const overlaps = ([x, y, r, b], [u, v, s, t], p = 0) => r + p > u && s + p > x && b + p > v && t + p > y;
const outside = ([x, y, r, b], [l, t, u, v]) => x < l || r > u || y < t || b > v;
function checkLabels(scene) {
const [x, y, w, h] = scene.viewBox, labels = [], issues = [];
let skipped = 0;
function visit(n, transformed = false) {
if (n.kind === 'raw') {
skipped++;
return;
}
if (n.attrs?.transform)
transformed = true;
if (n.kind === 'math') {
if (transformed) {
skipped++;
return;
}
const bounds = box(n);
if (outside(bounds, [x, y, x + w, y + h]))
issues.push({ kind: 'overflow', tex: n.tex });
for (const other of labels)
if (overlaps(bounds, other.bounds))
issues.push({ kind: 'overlap', tex: n.tex, other: other.tex });
labels.push({ tex: n.tex, bounds });
}
else
n.children?.forEach(c => visit(c, transformed));
}
visit(scene);
return { checked: labels.length, skipped, issues };
}
function intersects([x, y, u, v], [l, t, r, b]) {
let lo = 0, hi = 1;
for (const [a, d, min, max] of [[x, u - x, l - 4, r + 4], [y, v - y, t - 4, b + 4]]) {
if (!d) {
if (a < min || a > max)
return false;
continue;
}
const p = (min - a) / d, q = (max - a) / d;
lo = Math.max(lo, Math.min(p, q));
hi = Math.min(hi, Math.max(p, q));
if (hi < lo)
return false;
}
return true;
}
exports.anchor = Symbol('automatic plot label');
function placeLabels(children, axes, formula) {
const pending = children.filter(n => n[exports.anchor]);
if (!pending.length)
return;
const taken = [], segments = [];
for (const n of [...axes, ...children]) {
const a = n.attrs ?? {};
if (n.kind === 'math' && !n[exports.anchor])
taken.push(box(n));
if (n.tag === 'circle')
taken.push([a.cx - a.r, a.cy - a.r, a.cx + a.r, a.cy + a.r]);
if (n.tag === 'line' && (a['stroke-opacity'] ?? 1) > .25)
segments.push([a.x1, a.y1, a.x2, a.y2]);
if (n.tag === 'path' && a.stroke !== 'none' && /^M[^A-DF-Za-df-z]*([L][^A-DF-Za-df-z]*)+$/.test(a.d)) {
const pts = a.d.split(/[ML]/).slice(1).map(p => p.trim().split(/[,\s]+/).map(Number));
for (let i = 1; i < pts.length; i++)
segments.push([...pts[i - 1], ...pts[i]]);
}
}
if (formula)
taken.push(box((0, core_js_1.label)(formula, 260, 32, { fontSize: 20 })));
for (const n of pending) {
const [x, y] = n[exports.anchor], [w, h, rise] = metrics(n);
const choices = [];
for (const pad of [9, 16, 25, 38])
for (const [i, [dx, dy]] of [[1, -1], [-1, -1], [1, 1], [-1, 1], [1, 0], [-1, 0], [0, -1], [0, 1]].entries()) {
const cx = x + dx * (w / 2 + pad), cy = y + dy * (h / 2 + pad), b = [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2];
const score = pad + i * .1 + 1e6 * outside(b, [6, 5, 514, 295]) + 1e4 * taken.filter(a => overlaps(a, b, 4)).length + 100 * segments.some(s => intersects(s, b));
choices.push({ b, cx, cy, score });
}
const best = choices.reduce((a, b) => a.score <= b.score ? a : b);
n.x = best.cx;
n.y = best.cy + rise;
taken.push(best.b);
delete n[exports.anchor];
}
}

}
