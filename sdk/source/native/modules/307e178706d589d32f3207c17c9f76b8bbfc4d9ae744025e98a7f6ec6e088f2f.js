function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.snap = snap;
exports.describeHandles = describeHandles;
exports.constrainPatch = constrainPatch;
exports.handlePatch = handlePatch;
function snap(value, p, continuous = false) {
if (!Number.isFinite(value))
throw RangeError('Expected finite parameter');
if (p.enum)
return p.enum[Math.max(0, Math.min(p.enum.length - 1, Math.round(value)))];
const { minimum, maximum, step } = p;
if (value <= minimum)
return minimum;
if (value >= maximum)
return maximum;
if (continuous && p.type === "number") return value;
const digits = x => { const [m, e = '0'] = String(x).split('e'); return (m.split('.')[1]?.length ?? 0) - Number(e); };
const places = Math.max(0, digits(minimum), digits(step));
const raw = minimum + Math.round((value - minimum) / step) * step;
const snapped = places <= 100 ? +raw.toFixed(places) : raw;
return Math.min(maximum, Math.max(minimum, snapped));
}
function keysOf(handle) {
const keys = handle.parameters ?? [handle.parameter];
if (!Array.isArray(keys) || !keys.length || keys.length > 2 || keys[0] !== handle.parameter ||
keys.some(k => typeof k !== 'string' || !k) || new Set(keys).size !== keys.length) {
throw TypeError('Expected a primary handle parameter and optional second coordinate');
}
return keys;
}
function describeHandles(scene, props) {
const handles = scene.handles ?? [];
if (!Array.isArray(handles))
throw TypeError('Expected an array of handles');
const seen = new Set();
const entries = handles.map(h => {
const keys = keysOf(h);
if (props) {
if (seen.has(h.parameter))
throw Error('Duplicate handle parameter ' + h.parameter);
if (keys.some(k => !Object.hasOwn(props, k) || props[k].enum) ||
!Array.isArray(h.at) || h.at.length !== 2 || !h.at.every(Number.isFinite) ||
typeof h.fromPoint !== 'function' || (h.constrain !== undefined && typeof h.constrain !== 'function')) {
throw Error('Invalid handle ' + h.parameter);
}
seen.add(h.parameter);
}
return [h.parameter, [...keys]];
});
return { handles: entries.map(([key]) => key), handleParameters: Object.fromEntries(entries) };
}
function constrainPatch(scene, patch, props) {
const next = { ...patch };
for (const h of scene.handles ?? []) {
const key = h.parameter;
if (h.constrain && Object.hasOwn(next, key)) {
next[key] = h.constrain(next[key], props[key], next);
}
}
return next;
}
function handlePatch(handle, point, props, continuous = false) {
const keys = keysOf(handle);
if (!Array.isArray(point) || point.length !== 2 || !point.every(Number.isFinite)) {
throw TypeError('Expected two finite scene coordinates');
}
const raw = handle.fromPoint(point);
const values = keys.length === 1 ? [raw] : raw;
if (!Array.isArray(values) || values.length !== keys.length)
throw TypeError('Expected one value per handle parameter');
const patch = Object.fromEntries(keys.map((k, i) => {
if (!Object.hasOwn(props, k))
throw RangeError('Unknown handle parameter ' + k);
return [k, snap(values[i], props[k], continuous)];
}));
return constrainPatch({ handles: [handle] }, patch, props);
}

}
