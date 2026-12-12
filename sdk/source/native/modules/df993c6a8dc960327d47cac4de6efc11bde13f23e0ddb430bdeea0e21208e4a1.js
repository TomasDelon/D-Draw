function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.areaUnder = areaUnder;
exports.arrow = arrow;
exports.arrowMarker = arrowMarker;
exports.disk = disk;
exports.diskIntersection = diskIntersection;
exports.plane = plane;
exports.plot = plot;
exports.polyline = polyline;
exports.transform = transform;
exports.tree = tree;
const core_js_1 = require("./core.js");
function plane([ox, oy], xUnit, yUnit = xUnit) {
return ([x, y]) => [ox + x * xUnit, oy - y * yUnit];
}
function transform([[a, b], [c, d]], [x, y]) {
return [a * x + b * y, c * x + d * y];
}
function polyline(points, closed = false, attrs = {}) {
const commands = points.map(([x, y], index) => {
if (!Number.isFinite(x) || !Number.isFinite(y)) {
throw new RangeError("The path contains a non-finite coordinate. Split disjoint curves into separate paths.");
}
return (index === 0 ? "M" : "L") + x + " " + y;
});
if (closed && commands.length)
commands.push("Z");
return (0, core_js_1.path)(commands.join(" "), attrs);
}
function sample({ fn, domain: [a, b], segments, project, precision }) {
if (!Number.isSafeInteger(segments) || segments < 1) {
throw new RangeError("The number of segments must be a positive integer.");
}
return Array.from({ length: segments + 1 }, (_, i) => {
const x = i === segments ? b : a + (b - a) * i / segments;
const point = project([x, fn(x)]);
if (precision === void 0)
return point;
return [Number(point[0].toFixed(precision)), Number(point[1].toFixed(precision))];
});
}
function plot(spec, attrs = {}) {
return polyline(sample(spec), false, attrs);
}
function areaUnder(spec, baseline = 0, attrs = {}) {
const [a, b] = spec.domain;
return polyline([...sample(spec), spec.project([b, baseline]), spec.project([a, baseline])], true, attrs);
}
function arrowMarker(id) {
return (0, core_js_1.el)("defs", {}, [(0, core_js_1.el)("marker", {
id,
viewBox: "0 0 8 8",
refX: 7,
refY: 4,
markerWidth: 5,
markerHeight: 5,
orient: "auto-start-reverse"
}, [(0, core_js_1.path)("M0 0 L8 4 L0 8", { fill: "currentColor", stroke: "none" })])]);
}
function arrow(from, to, markerId, attrs = {}) {
return (0, core_js_1.line)(...from, ...to, { "marker-end": "url(#" + markerId + ")", ...attrs });
}
function disk({ center, radius }, attrs = {}) {
return (0, core_js_1.circle)(...center, radius, attrs);
}
function diskIntersection(a, b, clipId, attrs = {}) {
return [
(0, core_js_1.el)("defs", {}, [(0, core_js_1.el)("clipPath", { id: clipId }, [disk(a)])]),
disk(b, { "clip-path": "url(#" + clipId + ")", ...attrs })
];
}
function tree(root, drawVertex, edgeStyle = {}) {
const edges = [];
const metrics = new Map();
function visit(vertex) {
if (metrics.has(vertex))
throw new Error("A tree vertex occurs more than once.");
const result = { size: 1, height: 0 };
metrics.set(vertex, result);
for (const child of vertex.children ?? []) {
edges.push([vertex, child]);
const childMetrics = visit(child);
result.size += childMetrics.size;
if (childMetrics.height + 1 >= result.height) {
result.height = childMetrics.height + 1;
result.deepest = child;
}
}
return result;
}
visit(root);
const longestPath = new Set();
let at = root;
while (at) {
longestPath.add(at);
at = metrics.get(at)?.deepest;
}
const lines = edges.map(([parent, child]) => {
const attrs = typeof edgeStyle === "function" ? edgeStyle(parent, child, longestPath.has(child)) : edgeStyle;
return (0, core_js_1.line)(...parent.at, ...child.at, attrs);
});
const vertices = Array.from(metrics, ([vertex, { size, height }]) => drawVertex(vertex, size, height));
return [...lines, ...vertices.flat()];
}

}
