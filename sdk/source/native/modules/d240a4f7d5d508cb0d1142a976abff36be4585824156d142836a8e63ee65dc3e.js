function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Stack = exports.Row = void 0;
exports.SphereStudy = SphereStudy;
const core_js_1 = require("../engine/src/core.js");
const render_mjs_1 = require("../render.mjs");
const spatial_mjs_1 = require("./spatial.mjs");
const planar_mjs_1 = require("./planar.mjs");
const objects_mjs_1 = require("../interactive/objects.mjs");
const Row = (scenes, options) => arrange(scenes, false, options);
exports.Row = Row;
const Stack = (scenes, options) => arrange(scenes, true, options);
exports.Stack = Stack;
function arrange(scenes, vertical, { gap = 0, title, description, crops = [], interactive = false } = {}) {
if (!Number.isFinite(gap) || gap < 0 || !scenes.length)
throw Error('Supply scenes and a nonnegative gap');
const boxes = scenes.map((s, i) => crops[i] ?? s.viewBox);
if (!boxes.every(b => b?.length === 4 && b.every(Number.isFinite) && b[2] > 0 && b[3] > 0))
throw Error('Expected valid panel viewBoxes');
const cross = Math.max(...boxes.map(b => b[vertical ? 2 : 3]));
let left = 0;
const handles = [], objects = [];
const children = scenes.map((s, i) => {
const box = boxes[i], w = box[2], h = box[3];
const x = vertical ? (cross - w) / 2 : left, y = vertical ? left : (cross - h) / 2;
if (interactive)
for (const handle of s.handles ?? []) {
const dx = x - box[0], dy = y - box[1];
handles.push({ ...handle, at: [handle.at[0] + dx, handle.at[1] + dy],
fromPoint: ([u, v]) => handle.fromPoint([u - dx, v - dy]) });
}
if (interactive)
for (const o of s.objects ?? []) {
if (o.points.some(([u, v]) => u < box[0] || u > box[0] + w || v < box[1] || v > box[1] + h))
throw RangeError('Interaction object ' + o.id + ' crosses a panel crop; use an in-panel region');
objects.push((0, objects_mjs_1.mapObject)(o, ([u, v]) => [u + x - box[0], v + y - box[1]]));
}
const attrs = ' x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"';
const panel = (0, render_mjs_1.inline)((0, render_mjs_1.svg)(s), 'panel' + i).replace(/^<svg\b([^>]*)>/, (_, root) => '<svg' + root.replace(/\s(?:x|y|width|height|viewBox)="[^"]*"/g, '') + attrs + ' viewBox="' + box.join(' ') + '">');
left += (vertical ? h : w) + gap;
return (0, core_js_1.raw)(panel);
});
const scene = { viewBox: vertical ? [0, 0, cross, left - gap] : [0, 0, left - gap, cross], title, description, children };
if (handles.length)
scene.handles = handles;
if (objects.length)
scene.objects = objects;
return scene;
}
function SphereStudy({ height = .52, layout = 'row' } = {}) {
if (!['row', 'stack'].includes(layout))
throw Error('Expected row or stack');
if (!Number.isFinite(height) || Math.abs(height) > .95)
throw Error('Expected plane height between −0.95 and 0.95');
const h = height, r = Math.sqrt(1 - h * h), radius = 94 * r;
const area = Math.PI * r * r;
const left = (0, spatial_mjs_1.SphereSection)({ height: h, triad: false, stable: true, elevation: .285,
formula: 'x^2+y^2+z^2=1', title: 'Plane section of the unit sphere' });
left.children.push((0, planar_mjs_1.MathLabel)('z=h' + (Number(h.toFixed(2)) === h ? '=' : '\\approx ') + h.toFixed(2), 260, 290, 17, { color: '#ce934e' }));
const right = (0, planar_mjs_1.Figure2D)({ id: 'disk', title: 'Disk cut from the unit ball', formula: 'A(h)=\\pi(1-h^2)' }, () => {
const x = 260, y = 159, angle = .48, X = x + radius * Math.cos(angle), Y = y - radius * Math.sin(angle);
return [
(0, core_js_1.circle)(x, y, 94, { ...planar_mjs_1.palette2D.dash, 'stroke-opacity': .34 }),
(0, core_js_1.circle)(x, y, radius, { stroke: '#ce934e', 'stroke-width': 2, fill: '#ce934e', 'fill-opacity': .15 }),
(0, core_js_1.line)(x, y, X, Y, { 'stroke-width': 1.6 }), (0, planar_mjs_1.Point)([x, y], 2.6),
(0, planar_mjs_1.MathLabel)('r', (x + X) / 2 - 4, (y + Y) / 2 - 6, 16),
(0, planar_mjs_1.MathLabel)('A\\approx ' + area.toFixed(3), 260, 290, 17, { color: '#ce934e' })
];
});
const compose = layout === 'stack' ? exports.Stack : exports.Row;
return compose([left, right], { gap: layout === 'stack' ? 15 : 0, title: 'A sphere and its cross section',
description: 'A horizontal plane at height h cuts a disk of radius √(1 − h²) from the unit ball.',
crops: [[80, 0, 360, 300], [100, 0, 320, 300]] });
}

}
