function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const planar_mjs_1 = require("../components/planar.mjs");
const studies_mjs_1 = require("../components/studies.mjs");
const geometry_js_1 = require("../engine/src/geometry.js");
const core_js_1 = require("../engine/src/core.js");
const definition_mjs_1 = require("../interactive/definition.mjs");
const objects_mjs_1 = require("../interactive/objects.mjs");
const placement_mjs_1 = require("../components/placement.mjs");
const markedLabel = (tex, at, size) => { const n = (0, planar_mjs_1.MathLabel)(tex, ...at, size); n[placement_mjs_1.anchor] = at; return n; };
const names = ['A', 'B', 'C'], sides = ['BC', 'CA', 'AB'];
exports.default = {
id: 'triangle-side-altitude', title: 'Altitudes of a triangle',
description: 'Click a side to reveal or hide its perpendicular height. Drag the apex.',
props: { x: (0, definition_mjs_1.parameter)('Apex x', 1.5, .6, 3.4, .05), y: (0, definition_mjs_1.parameter)('Apex y', 2.6, 1.3, 3.3, .05),
side: (0, definition_mjs_1.choice)('Selected side', 'none', ['none', ...sides]) },
labelMode: 'discrete', labelParameters: ['side'],
build({ x, y, side }) {
const geometry = (0, studies_mjs_1.triangleGeometry)([0, 0], [4, 0], [x, y]);
const P = ([u, v]) => [130 + 65 * u, 278 - 65 * v], inverse = ([u, v]) => [(u - 130) / 65, (278 - v) / 65];
const V = geometry.vertices.map(P), F = geometry.feet.map(P), i = sides.indexOf(side);
const scene = (0, planar_mjs_1.Figure2D)({ id: 'triangle-side-altitude', title: 'Altitudes of a triangle',
formula: i < 0 ? '\\triangle ABC' : names[i] + 'H_' + names[i] + '\\perp ' + side }, () => {
const nodes = [(0, geometry_js_1.polyline)(V, true, { stroke: 'currentColor', 'stroke-width': 1.5 })];
if (i >= 0) {
const v = V[i], foot = F[i], b = V[(i + 1) % 3], c = V[(i + 2) % 3];
const target = Math.hypot(b[0] - foot[0], b[1] - foot[1]) > 1e-6 ? b : c;
const u = c.map((z, j) => z - b[j]), t = ((foot[0] - b[0]) * u[0] + (foot[1] - b[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2);
if (t < 0 || t > 1)
nodes.push((0, core_js_1.line)(...foot, ...(t < 0 ? b : c), planar_mjs_1.palette2D.dash));
nodes.push((0, core_js_1.line)(...b, ...c, { ...planar_mjs_1.palette2D.blue, 'stroke-width': 2.5 }), (0, core_js_1.line)(...v, ...foot, { ...planar_mjs_1.palette2D.orange, 'data-altitude': side }), (0, studies_mjs_1.RightAngle)(foot, v, target, { size: 8, attrs: planar_mjs_1.palette2D.orange }), (0, planar_mjs_1.Point)(foot, 2.6), markedLabel('H_' + names[i], foot, 14));
}
V.forEach((v, i) => nodes.push((0, planar_mjs_1.Point)(v, 3), markedLabel(names[i], v, 16)));
return nodes;
});
(0, placement_mjs_1.placeLabels)(scene.children, V.map((v, i) => (0, core_js_1.line)(...v, ...V[(i + 1) % 3])));
scene.handles = [{ parameter: 'x', parameters: ['x', 'y'], at: V[2], fromPoint: inverse }];
scene.objects = sides.map((s, i) => (0, objects_mjs_1.interactionObject)('side-' + s, [V[(i + 1) % 3], V[(i + 2) % 3]], {
label: 'Side ' + s + ': ' + (side === s ? 'hide' : 'reveal') + ' the altitude from ' + names[i],
patch: { side: s }, toggle: { side: 'none' }
}));
return scene;
}
};

}
