function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.numberTemplate = exports.interactionObject = void 0;
exports.parameter = parameter;
exports.choice = choice;
exports.customProvider = customProvider;
const handles_mjs_1 = require("./handles.mjs");
const objects_mjs_1 = require("./objects.mjs");
var objects_mjs_2 = require("./objects.mjs");
Object.defineProperty(exports, "interactionObject", { enumerable: true, get: function () { return objects_mjs_2.interactionObject; } });
var number_template_mjs_1 = require("./number-template.mjs");
Object.defineProperty(exports, "numberTemplate", { enumerable: true, get: function () { return number_template_mjs_1.numberTemplate; } });
const interaction_mjs_1 = require("./interaction.mjs");
const identifier = /^[A-Za-z_][A-Za-z0-9_-]*$/;
function parameter(label, value, minimum, maximum, step = .01, type = 'number') {
return { label, type, default: value, minimum, maximum, step };
}
function choice(label, value, values) {
return { label, type: 'string', default: value, enum: values };
}
const object = o => o && typeof o === 'object' && !Array.isArray(o);
const nonempty = s => typeof s === 'string' && s.trim().length;
function checkValue(p, v, k) {
if (p.enum ? !p.enum.includes(v) : !Number.isFinite(v) || v < p.minimum || v > p.maximum ||
(p.type === 'integer' && (!Number.isSafeInteger(v) || (v - p.minimum) % p.step !== 0)))
throw RangeError('Invalid value for ' + k + '. Expected ' + (p.enum?.join(', ') || p.minimum + ' to ' + p.maximum));
}
function customProvider(definition) {
if (!object(definition))
throw TypeError('Default export must be a recipe object');
const { id, title, description = '', dimension = 2, props = {}, build, adaptivePreview = false } = definition;
if (!nonempty(id) || !identifier.test(id) || !nonempty(title) || typeof description !== 'string' ||
![2, 3].includes(dimension) || !object(props) || typeof build !== 'function' || typeof adaptivePreview !== 'boolean')
throw TypeError('Expected a recipe with id, title, props and build(params, options)');
const defaults = {};
for (const [k, p] of Object.entries(props)) {
if (!identifier.test(k) || Object.hasOwn(Object.prototype, k) || !object(p) || !nonempty(p.label))
throw Error('Invalid parameter ' + k);
if (p.type === 'string') {
if (!Array.isArray(p.enum) || !p.enum.length || !p.enum.every(nonempty) || new Set(p.enum).size !== p.enum.length)
throw TypeError('Invalid choices for ' + k);
}
else {
if (!['number', 'integer'].includes(p.type) || p.enum !== undefined ||
![p.minimum, p.maximum, p.step].every(p.type === 'integer' ? Number.isSafeInteger : Number.isFinite) ||
!(p.step > 0) || p.minimum >= p.maximum || !Number.isFinite(p.maximum - p.minimum) ||
(p.type === 'integer' && (p.maximum - p.minimum) % p.step !== 0))
throw RangeError('Invalid range or step for ' + k);
}
checkValue(p, p.default, k);
defaults[k] = p.default;
}
const clickStep = (0, interaction_mjs_1.validateClickStep)(definition.clickStep, props);
function descriptor(name) {
if (name !== id)
throw RangeError('Runtime expects ' + id);
return { id, title, description, dimension, props, clickStep };
}
function recipe(name, params = {}, theme = 'light', { preview = false } = {}) {
descriptor(name);
if (!object(params))
throw TypeError('Expected named props');
for (const [k, v] of Object.entries(params)) {
if (!Object.hasOwn(props, k))
throw RangeError('Unknown prop ' + k);
checkValue(props[k], v, k);
}
const scene = build({ ...defaults, ...params }, { theme, preview: preview && adaptivePreview });
if (!scene || !Array.isArray(scene.viewBox) || !Array.isArray(scene.children))
throw TypeError('build() must return a diagram scene');
(0, handles_mjs_1.describeHandles)(scene, props);
(0, objects_mjs_1.describeObjects)(scene, props);
return scene;
}
function describe() {
const scene = recipe(id);
return { id, title, description, dimension, parameters: structuredClone(props), controls: Object.keys(props), clickStep,
...(0, handles_mjs_1.describeHandles)(scene), objects: (0, objects_mjs_1.describeObjects)(scene, props), adaptivePreview, orbit: !!(dimension === 3 && props.azimuth && props.elevation),
zoom: true, undo: true, snapshot: true, staticExport: true, timeline: Object.keys(props).length > 0 };
}
return { descriptor, recipe, describe, supportsPreview: () => adaptivePreview };
}

}
