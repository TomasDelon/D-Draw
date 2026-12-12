function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.objectLayer = objectLayer;
const objects_mjs_1 = require("./objects.mjs");
function objectLayer({ ns, attr, accent }) {
const layer = ns('g', { id: 'md-objects' }), elements = new Map();
let items = [], params = {}, hovered, focused;
const outline = o => o.points.map(p => p.join(',')).join(' ');
function paint() {
for (const o of items) {
const entry = elements.get(o.id);
if (!entry)
continue;
const { highlight, target, title } = entry;
const show = o.id === hovered || o.id === focused;
attr(highlight, { 'stroke-opacity': show ? .8 : 0, 'fill-opacity': show && o.fill ? .06 : 0 });
if (o.toggle)
attr(target, { 'aria-pressed': String((0, objects_mjs_1.objectPressed)(o, params)) });
else
target.removeAttribute('aria-pressed');
title.textContent = o.label;
}
}
function update(objects, values, zoom, radius) {
items = objects;
params = values;
const ids = new Set(items.map(o => o.id));
for (const [id, n] of elements)
if (!ids.has(id)) {
n.group.remove();
elements.delete(id);
if (hovered === id)
hovered = undefined;
if (focused === id)
focused = undefined;
}
for (const o of items) {
let entry = elements.get(o.id);
const tag = o.closed ? 'polygon' : 'polyline';
if (entry && entry.target.localName !== tag) {
entry.group.remove();
elements.delete(o.id);
entry = undefined;
}
if (!entry) {
const group = ns('g'), highlight = ns(tag, { fill: 'none', stroke: accent, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'pointer-events': 'none' });
const target = ns(tag, { id: 'md-object-' + o.id, 'data-md-object': o.id, stroke: 'transparent', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
const title = ns('title'), info = ns('metadata');
info.append(title);
target.append(info);
target.style.outline = 'none';
target.style.setProperty('-webkit-tap-highlight-color', 'transparent');
target.addEventListener('focus', () => { focused = o.id; paint(); });
target.addEventListener('blur', () => { if (focused === o.id)
focused = undefined; paint(); });
group.append(highlight, target);
layer.append(group);
elements.set(o.id, entry = { group, highlight, target, title });
}
const { highlight, target } = entry, points = outline(o);
const action = !!o.patch, drag = o.drag !== undefined;
attr(highlight, { points, fill: o.fill ? accent : 'none', 'stroke-width': 2.8 / zoom });
attr(target, { points, fill: o.fill ? 'transparent' : 'none', 'stroke-width': 2 * radius / zoom,
'pointer-events': o.fill ? 'all' : 'stroke', cursor: drag ? 'grab' : action ? 'pointer' : 'help',
'aria-label': o.label, tabindex: drag ? -1 : 0, role: action ? 'button' : 'img' });
if (drag)
target.setAttribute('aria-hidden', 'true');
else
target.removeAttribute('aria-hidden');
}
paint();
}
function pick(p, fallback) {
let best = items.find(o => o.id === fallback), distance = best ? (0, objects_mjs_1.regionDistance)(best, p) : Infinity;
for (const o of items) {
const d = (0, objects_mjs_1.regionDistance)(o, p);
if (d < distance - 1e-6) {
best = o;
distance = d;
}
}
return best;
}
function hover(id) { if (id === hovered)
return; hovered = id; paint(); }
return { layer, update, pick, hover, focus(id, pointer = false) {
elements.get(id)?.target.focus({ preventScroll: true });
if (pointer) {
focused = undefined;
paint();
}
}, keyboardFocus(id) { focused = id; paint(); }, get(id) { return items.find(o => o.id === id); } };
}

}
