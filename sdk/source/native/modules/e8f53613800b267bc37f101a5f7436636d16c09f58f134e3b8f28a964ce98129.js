function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.interactionObject = interactionObject;
exports.describeObjects = describeObjects;
exports.objectPressed = objectPressed;
exports.objectPatch = objectPatch;
exports.actionCoverage = actionCoverage;
exports.mapObject = mapObject;
exports.closestRegionPoint = closestRegionPoint;
exports.regionDistance = regionDistance;
const identifier = /^[A-Za-z_][A-Za-z0-9_-]*$/;
const point = p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
const object = o => o && typeof o === 'object' && !Array.isArray(o);
function interactionObject(id, points, { label, drag, patch, toggle, closed = false, fill = false, grab = 'handle' } = {}) {
return { id, points, label, drag, patch, toggle, closed, fill, grab };
}
function validPatch(patch, props) {
if (!object(patch) || !Object.keys(patch).length)
throw TypeError('Expected nonempty object action patch');
for (const [key, value] of Object.entries(patch)) {
if (!Object.hasOwn(props, key))
throw RangeError('Unknown object action parameter ' + key);
const p = props[key];
if (p.enum ? !p.enum.includes(value) : !Number.isFinite(value) || value < p.minimum || value > p.maximum ||
(p.type === 'integer' && (!Number.isSafeInteger(value) || (value - p.minimum) % p.step !== 0)))
throw RangeError('Invalid object action value for ' + key);
}
}
function describeObjects(scene, props) {
const objects = scene.objects ?? [];
if (!Array.isArray(objects))
throw TypeError('Expected an array of interaction objects');
const ids = new Set(), handles = new Set((scene.handles ?? []).map(h => h.parameter));
return objects.map(o => {
if (!object(o) || typeof o.id !== 'string' || !identifier.test(o.id) || ids.has(o.id) ||
typeof o.label !== 'string' || !o.label.trim() || o.label.length > 160 ||
!Array.isArray(o.points) || o.points.length < 2 || o.points.length > 256 || !o.points.every(point) ||
(o.closed !== undefined && typeof o.closed !== 'boolean') || (o.fill !== undefined && typeof o.fill !== 'boolean') ||
(o.fill && (!o.closed || o.points.length < 3)) ||
(o.grab !== undefined && (!['handle', 'nearest'].includes(o.grab) || (o.grab === 'nearest' && (o.drag === undefined || o.fill)))))
throw TypeError('Invalid interaction object ' + (o?.id ?? ''));
ids.add(o.id);
if (o.drag !== undefined && (!handles.has(o.drag) || o.patch !== undefined || o.toggle !== undefined))
throw RangeError('Object drag must reference an existing handle, without an action patch');
if (o.patch !== undefined && props)
validPatch(o.patch, props);
if (o.toggle !== undefined) {
if (!o.patch)
throw TypeError('Toggle requires a patch');
if (props)
validPatch(o.toggle, props);
if (Object.keys(o.toggle).sort().join() !== Object.keys(o.patch).sort().join())
throw TypeError('Toggle must use the same parameters as its patch');
}
return { id: o.id, label: o.label, kind: o.drag !== undefined ? 'drag' : o.patch ? 'action' : 'inspect',
...(o.drag !== undefined ? { handle: o.drag } : o.patch ? { parameters: Object.keys(o.patch) } : {}) };
});
}
function objectPressed(o, params) {
return !!o.patch && Object.entries(o.patch).every(([k, v]) => params[k] === v);
}
function objectPatch(o, params) {
if (!o.patch)
return undefined;
return objectPressed(o, params) && o.toggle ? o.toggle : o.patch;
}
function actionCoverage(objects, props) {
const values = new Map();
for (const o of objects ?? [])
for (const patch of [o.patch, o.toggle]) {
if (!patch || Object.keys(patch).length !== 1)
continue;
const [[k, v]] = Object.entries(patch);
if (!values.has(k))
values.set(k, new Set());
values.get(k).add(v);
}
return [...values].filter(([k, vs]) => {
const p = props[k];
if (!p)
return false;
if (p.enum)
return p.enum.every(v => vs.has(v));
if (p.type !== 'integer')
return false;
const n = (p.maximum - p.minimum) / p.step + 1;
return n <= vs.size && Array.from({ length: n }, (_, i) => p.minimum + i * p.step).every(v => vs.has(v));
}).map(([k]) => k);
}
function mapObject(o, project) { return { ...o, points: o.points.map(project) }; }
function closestRegionPoint(o, p) {
let distance = Infinity, closest = o.points[0];
const n = o.points.length;
for (let i = 0; i < n - (o.closed ? 0 : 1); i++) {
const a = o.points[i], b = o.points[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], d = dx * dx + dy * dy;
const t = d ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / d)) : 0;
const q = [a[0] + t * dx, a[1] + t * dy], d0 = Math.hypot(p[0] - q[0], p[1] - q[1]);
if (d0 < distance) {
distance = d0;
closest = q;
}
}
return closest;
}
function regionDistance(o, p) {
const closest = closestRegionPoint(o, p), distance = Math.hypot(p[0] - closest[0], p[1] - closest[1]);
const n = o.points.length;
if (o.fill) {
let inside = false;
for (let i = 0, j = n - 1; i < n; j = i++) {
const a = o.points[i], b = o.points[j];
if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0])
inside = !inside;
}
if (inside)
return 0;
}
return distance;
}

}
