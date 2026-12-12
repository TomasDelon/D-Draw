function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.numberSignature = numberSignature;
exports.createNumericRenderer = createNumericRenderer;
const number_template_mjs_1 = require("./number-template.mjs");
function numberSignature(value, metrics) {
const neg = value.startsWith('-'), [integer, fraction = ''] = value.replace(/^-/, '').split('.');
let h = 0, d = 0;
for (const c of integer + fraction) {
const m = metrics[c];
if (!m)
throw RangeError('Unsupported decimal character');
h = Math.max(h, m[0]);
d = Math.max(d, m[1]);
}
return [neg ? 1 : 0, integer.length, fraction.length, h, d].join('/');
}
function createNumericRenderer({ metrics, glyphs, strings, templates, fixed }) {
const literals = new Map(fixed), rules = templates.map(t => ({ ...t, pattern: (0, number_template_mjs_1.numberPattern)(t.spec) }));
const cache = new Map();
return (tex, display = false) => {
const key = (display ? 'D' : 'I') + tex;
if (literals.has(key))
return literals.get(key);
if (cache.has(key))
return cache.get(key);
for (const t of rules) {
if (t.display !== !!display)
continue;
const match = t.pattern.exec(tex);
if (!match)
continue;
const values = match.slice(1), signature = values.map(v => numberSignature(v, metrics)).join(';');
const row = t.rows[signature];
if (!row)
throw Error('Missing numeric template layout: ' + tex);
const digits = values.map(v => v.replace(/[-.]/g, ''));
const [width, height, depth, ...tokens] = row;
const svg = tokens.map(n => {
if (n >= 0)
return strings[n];
const i = -1 - n, slot = Math.floor(i / 16), index = i % 16;
return glyphs[digits[slot][index]];
}).join('');
const result = Object.freeze({ svg, width, height, depth });
if (cache.size >= 768)
cache.delete(cache.keys().next().value);
cache.set(key, result);
return result;
}
throw Error('Unknown precompiled numeric label: ' + tex);
};
}

}
