function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.interactionMode = interactionMode;
exports.validateClickStep = validateClickStep;
exports.planInteraction = planInteraction;
exports.progressForValue = progressForValue;
exports.cycleStep = cycleStep;
const objects_mjs_1 = require("./objects.mjs");
function interactionMode(value = 'minimal') {
if (value !== 'minimal' && value !== 'toolbar')
throw RangeError('Expected minimal or toolbar interaction');
return value;
}
function validateClickStep(key, props) {
if (key == null)
return undefined;
if (typeof key !== 'string' || !Object.hasOwn(props, key) ||
!(props[key].enum || props[key].type === 'integer'))
throw RangeError('clickStep must name an integer or choice parameter');
return key;
}
function planInteraction({ mode, controls, props = {}, handles = [], objects = [], orbit = false, clickStep, timeline }) {
if (mode === 'toolbar')
return { parameters: [...controls], timeline: !!timeline };
const direct = new Set(handles.flatMap(h => h.parameters ?? [h.parameter]));
if (orbit) {
direct.add('azimuth');
direct.add('elevation');
}
if (clickStep)
direct.add(clickStep);
for (const key of (0, objects_mjs_1.actionCoverage)(objects, props))
direct.add(key);
const tracks = Object.entries(timeline?.tracks ?? {});
const timeVisible = tracks.some(([k]) => !direct.has(k));
if (timeVisible && tracks.length === 1) {
const [key, values] = tracks[0], p = props[key];
if (p && (p.enum ? p.enum.every(v => values.includes(v)) :
values.includes(p.minimum) && values.includes(p.maximum)))
direct.add(key);
}
return { parameters: controls.filter(k => !direct.has(k)), timeline: timeVisible };
}
function progressForValue(timeline, value) {
const tracks = Object.values(timeline?.tracks ?? {});
if (tracks.length !== 1)
return undefined;
const values = tracks[0], last = values.length - 1;
if (typeof values[0] !== 'number') {
const i = values.indexOf(value);
return i >= 0 && new Set(values).size === values.length ? i / last : undefined;
}
const direction = Math.sign(values[last] - values[0]);
if (!direction || values.some((v, i) => i && direction * (v - values[i - 1]) <= 0))
return undefined;
if (direction * (value - values[0]) < 0 || direction * (values[last] - value) < 0)
return undefined;
if (value === values[last])
return 1;
const i = values.findIndex((v, i) => i < last && direction * (value - v) >= 0 && direction * (values[i + 1] - value) > 0);
if (i < 0)
return undefined;
let t = (value - values[i]) / (values[i + 1] - values[i]);
if (timeline.easing === 'cosine')
t = Math.acos(1 - 2 * t) / Math.PI;
return (i + t) / last;
}
function cycleStep(prop, value, direction) {
if (prop.enum) {
const n = prop.enum.length, i = prop.enum.indexOf(value);
return prop.enum[((i + direction) % n + n) % n];
}
const next = value + direction * prop.step;
return next > prop.maximum ? prop.minimum : next < prop.minimum ? prop.maximum : next;
}

}
