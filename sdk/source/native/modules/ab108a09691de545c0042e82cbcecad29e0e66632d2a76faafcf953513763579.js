function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mountSvg = mountSvg;
const render_mjs_1 = require("../render.mjs");
const handles_mjs_1 = require("./handles.mjs");
const timeline_mjs_1 = require("./timeline.mjs");
const interaction_mjs_1 = require("./interaction.mjs");
const objects_mjs_1 = require("./objects.mjs");
const discovery_mjs_1 = require("./discovery.mjs");
const object_layer_mjs_1 = require("./object-layer.mjs");
const NS = 'http://www.w3.org/2000/svg';
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function mountSvg(root, config, { recipe, descriptor, supportsPreview }) {
const spec = descriptor(config.id), props = spec.props;
const initial = Object.fromEntries(Object.entries(props).map(([k, p]) => [k, p.default]));
Object.assign(initial, config.params);
const mode = config.interaction ?? 'toolbar', minimal = mode === 'minimal';
const clickStep = minimal ? config.clickStep : undefined, continuous = minimal && config.continuousDrag;
const liveSphere=continuous&&config.id==='sphere-section';
let motion, layoutReady = false, preferredHandle;
let plan = { parameters: config.controls, timeline: !!config.timeline };
let state = { params: initial, zoom: 1, offset: [0, 0], ...(config.timeline ? { progress: 0 } : {}) }, scene, displayedPreview = false;
const original = JSON.stringify(state);
let selected = 0, active = null, pending = null, raf = 0, disposed = false;
const pointers = new Map(), history = [], future = [];
const cleanups = [];
const doc = root.ownerDocument;
const [x0, y0, w, h] = config.viewBox;
const scale = w / 520;
let bar = 100 * scale, sliderRight = 260;
const dark = config.theme === 'dark', ink = dark ? '#ededed' : '#202020', paper = dark ? '#101010' : '#fcfcfc', accent = '#cd9256';
const ns = (tag, attrs = {}, label) => { const e = doc.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs))
e.setAttribute(k, String(v)); if (label != null)
e.textContent = label; return e; };
const bind = (e, t, fn, opts) => { e.addEventListener(t, fn, opts); cleanups.push(() => e.removeEventListener(t, fn, opts)); };
const attr = (e, a) => { for (const [k, v] of Object.entries(a))
e.setAttribute(k, String(v)); };
const viewport = ns('svg', { id: 'md-viewport', x: x0, y: y0, width: w, height: h, viewBox: config.viewBox.join(' '), overflow: 'hidden', tabindex: 0, role: 'group', 'aria-label': 'Diagram. Drag to rotate or pan, use plus and minus to zoom.' });
viewport.style.touchAction = 'none';
viewport.style.userSelect = 'none';
if (minimal) {
viewport.style.outline = 'none';
viewport.style.outlineOffset = '-1px';
viewport.style.setProperty('-webkit-tap-highlight-color', 'transparent');
}
const art = ns('g', { id: 'md-art', 'pointer-events': 'none' }), handles = ns('g', { id: 'md-handles' });
const targets = ns('g', { 'aria-hidden': 'true' });
handles.append(targets);
const hit = ns('rect', { id: 'md-hit', fill: 'transparent', 'pointer-events': 'all' });
const objects = (0, object_layer_mjs_1.objectLayer)({ ns, attr, accent });
viewport.append(hit, art, objects.layer, handles);
const controls = ns('g', { id: 'md-controls', transform: 'translate(' + x0 + ' ' + (y0 + h) + ') scale(' + scale + ')', color: ink, fill: ink, 'font-family': 'system-ui, sans-serif', 'font-size': 15 });
controls.append(ns('rect', { id: 'md-toolbar-bg', width: 520, height: 100, fill: paper }), ns('path', { d: 'M12 0H508', stroke: ink, 'stroke-opacity': .14, fill: 'none' }));
let controlsNames = config.controls;
const label = ns('text', { x: 105, y: 23, 'font-size': 16, 'font-weight': 500 });
const value = ns('text', { x: 505, y: 23, 'text-anchor': 'end', 'font-size': 15 });
const status = ns('text', { x: 16, y: 95, 'font-size': 11, opacity: .75, role: 'status', 'aria-live': 'polite' });
const buttons = {};
function button(id, text, x, y, width, fn, name = text) {
const g = ns('g', { id: 'md-' + id, transform: 'translate(' + x + ' ' + y + ')', tabindex: 0, role: 'button', 'aria-label': name, cursor: 'pointer' });
g.append(ns('rect', { width, height: 32, rx: 5, fill: ink, 'fill-opacity': .045, stroke: ink, 'stroke-opacity': .22 }), ns('text', { x: width / 2, y: 21, 'text-anchor': 'middle', 'pointer-events': 'none' }, text));
bind(g, 'click', e => { e.stopPropagation(); fn(); });
bind(g, 'keydown', e => { if (e.key === 'Enter' || e.key === ' ') {
e.preventDefault();
e.stopPropagation();
fn();
} });
bind(g, 'focus', () => g.firstChild.setAttribute('stroke-opacity', '1'));
bind(g, 'blur', () => g.firstChild.setAttribute('stroke-opacity', '.22'));
controls.append(g);
buttons[id] = g;
return g;
}
const track = ns('g', { id: 'md-slider', role: 'slider', tabindex: 0, cursor: 'ew-resize' });
track.style.touchAction = 'none';
track.append(ns('rect', { x: 12, y: 32, width: 264, height: 48, fill: 'transparent' }), ns('path', { d: 'M28 52H260', stroke: ink, 'stroke-width': 3, 'stroke-opacity': .24 }), ns('path', { id: 'md-fill', stroke: accent, 'stroke-width': 3 }), ns('circle', { id: 'md-knob', cy: 52, r: 7, fill: accent, stroke: paper, 'stroke-width': 1.5 }));
controls.append(label, value, track);
if (!minimal)
controls.append(status);
else
attr(status, { x: x0 + 12 * scale, y: y0 + h - 9 * scale, fill: ink, 'font-size': 11 * scale, opacity: 0, 'pointer-events': 'none' });
function cycle(d) { if (!controlsNames.length)
return; selected = (selected + d + controlsNames.length) % controlsNames.length; showControls(); }
button('previous', '‹', 12, 4, 36, () => cycle(-1), 'Previous parameter');
button('next', '›', 53, 4, 36, () => cycle(1), 'Next parameter');
button('minus', '−', 280, 36, 35, () => changeView(.8), 'Zoom out');
button('plus', '+', 320, 36, 35, () => changeView(1.25), 'Zoom in');
button('undo', '↶', 360, 36, 35, () => undo(), 'Undo');
button('redo', '↷', 400, 36, 35, () => redo(), 'Redo');
button('reset', 'Reset', 440, 36, 68, () => reset(), 'Reset figure');
let error = '';
function selectParameter(key) {
preferredHandle = key;
const index = controlsNames.indexOf(key);
if (index !== -1 && index !== selected) {
selected = index;
showControls();
}
}
function report(message) {
error = message;
if (minimal) {
status.textContent = message;
attr(status, { opacity: message ? 1 : 0 });
if (message)
root.setAttribute('data-md-status', message);
else
root.removeAttribute('data-md-status');
return;
}
const msg = message || ((canOrbit ? 'Drag to rotate' : scene?.handles?.length ? 'Drag a point or use the arrow keys' : state.zoom > 1 ? 'Drag to pan' : 'Zoom in to pan') + '  ·  ' + state.zoom.toFixed(2) + '×');
if (status.textContent !== msg)
status.textContent = msg;
}
const canOrbit = !!(spec.dimension === 3 && props.azimuth && props.elevation);
function updatePlan() {
if (active)
return;
const next = (0, interaction_mjs_1.planInteraction)({ mode, controls: config.controls, props, handles: scene?.handles, objects: scene?.objects, orbit: canOrbit, clickStep, timeline: config.timeline });
if (JSON.stringify(plan) === JSON.stringify(next))
return;
const key = controlsNames[selected];
plan = next;
controlsNames = plan.parameters;
selected = Math.max(0, controlsNames.indexOf(key));
if (layoutReady)
layoutControls();
}
function showControls() {
if(liveSphere&&minimal&&layoutReady&&!controlsNames.length&&!plan.timeline&&!controls.isConnected){report(error);return}
const k = controlsNames[selected], p = props[k], v = state.params[k];
const visible = !!p;
track.setAttribute('visibility', visible ? 'visible' : 'hidden');
if (minimal) {
for (const el of [label, value])
el.setAttribute('display', visible ? 'inline' : 'none');
}
for (const id of ['previous', 'next'])
buttons[id].setAttribute('visibility', controlsNames.length > 1 ? 'visible' : 'hidden');
label.setAttribute('x', controlsNames.length > 1 ? (sliderRight > 260 ? '155' : '105') : '16');
label.textContent = p?.label ?? 'View controls';
value.textContent = p ? String(typeof v === 'number' ? +v.toPrecision(6) : v) : '';
if (label.isConnected) {
const max = 490 - value.getComputedTextLength() - Number(label.getAttribute('x'));
label.removeAttribute('textLength');
if (max > 0 && label.getComputedTextLength() > max)
attr(label, { textLength: max, lengthAdjust: 'spacingAndGlyphs' });
}
if (p) {
const min = p.enum ? 0 : p.minimum, max = p.enum ? p.enum.length - 1 : p.maximum, n = p.enum ? p.enum.indexOf(v) : v;
const pos = 28 + (sliderRight - 28) * (max === min ? 0 : (n - min) / (max - min));
attr(track, { 'aria-label': p.label, 'aria-valuemin': min, 'aria-valuemax': max, 'aria-valuenow': n, 'aria-valuetext': String(v) });
const cy = track.lastChild.getAttribute('cy');
attr(track.lastChild, { cx: pos });
attr(track.children[2], { d: 'M28 ' + cy + 'H' + pos });
}
for (const id of ['undo', 'redo']) {
const ok = id === 'undo' ? history.length : future.length;
buttons[id].setAttribute('aria-disabled', String(!ok));
buttons[id].setAttribute('opacity', ok ? '1' : '.45');
}
report(error);
}
// The sphere's world geometry and depth ordering still come from the original
// 3D renderer. Keep stable sphere face DOM nodes and update the moving plane
// and section in their correct painter order. Only the small TeX/triad shell
// needs SVG serialization when the camera or material changes.
let liveRoot,liveMesh,liveKey,liveNodes=new Map();
function renderRetainedSphere(s,p){
 const key=JSON.stringify([p.azimuth,p.elevation,p.material]),same=key===liveKey;
 if(!liveRoot||!same){
  const shell={...s,children:s.children.filter(n=>!n._liveKey)};
  const parsed=new DOMParser().parseFromString((0,render_mjs_1.svg)(shell,{theme:config.theme,prefix:'live'}),'image/svg+xml');
  if(parsed.querySelector('parsererror'))throw Error('Invalid live sphere shell');
  liveRoot=doc.importNode(parsed.documentElement,true);
  if(!liveMesh)liveMesh=ns('g',{id:'md-live-sphere-mesh'});
  liveRoot.querySelector('[data-tex]').after(liveMesh);
  liveKey=key;
 }
 const next=new Map(),ordered=[];
 for(const n of s.children){
  if(!n._liveKey)continue;
  let item=liveNodes.get(n._liveKey);
  if(!item||item.el.localName!==n.tag){item={el:ns(n.tag,{}),source:null};item.el.setAttribute('data-polish-role',n._liveRole)}
  if(item.source!==n){
   if(item.source)for(const k of Object.keys(item.source.attrs))if(n.attrs[k]==null)item.el.removeAttribute(k);
   for(const [k,v]of Object.entries(n.attrs))if(v!=null&&item.el.getAttribute(k)!==String(v))item.el.setAttribute(k,String(v));
   item.source=n;
  }
  next.set(n._liveKey,item);ordered.push(item);
 }
 for(const [k,item]of liveNodes)if(!next.has(k))item.el.remove();
 if(!same){liveMesh.replaceChildren(...ordered.map(i=>i.el))}
 else{
  // Static nodes are already in the correct relative depth order.
  // Move only dynamic nodes, preserving the sphere's DOM identity.
  let run=doc.createDocumentFragment();
  for(const item of ordered){
   if(item.source._liveStatic){if(run.childNodes.length)liveMesh.insertBefore(run,item.el)}
   else run.append(item.el);
  }
  if(run.childNodes.length)liveMesh.append(run);
 }
 liveNodes=next;
 const desc=liveRoot.querySelector('desc');if(desc&&desc.textContent!==s.description)desc.textContent=s.description;
 return liveRoot;
}
function geometry(p, preview) {
const s = recipe(config.id, p, config.theme, { preview });
let el;
if(liveSphere)el=renderRetainedSphere(s,p);
else{
 const xml=(0,render_mjs_1.svg)(s,{theme:config.theme,prefix:'live'});
 const parsed=new DOMParser().parseFromString(xml,'image/svg+xml');
 if(parsed.querySelector('parsererror'))throw Error('Invalid generated SVG');
 el=doc.importNode(parsed.documentElement,true);
}
attr(el, { x: x0, y: y0, width: w, height: h });
const [x, y, width, height] = el.getAttribute('viewBox').split(/\s+/).map(Number);
if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0)
throw Error('Invalid figure bounds');
const unit = Math.min(w / width, h / height), origin = [x0 + (w - width * unit) / 2 - x * unit, y0 + (h - height * unit) / 2 - y * unit];
(0, handles_mjs_1.describeHandles)(s, props);
(0, objects_mjs_1.describeObjects)(s, props);
const mapped = (s.handles ?? []).map(handle => {
return { ...handle, at: handle.at.map((v, i) => origin[i] + v * unit),
fromPoint: p => handle.fromPoint(p.map((v, i) => (v - origin[i]) / unit)) };
});
const mappedObjects = (s.objects ?? []).map(o => (0, objects_mjs_1.mapObject)(o, p => p.map((v, i) => origin[i] + v * unit)));
return { scene: { ...s, handles: mapped, objects: mappedObjects }, el };
}
const handleElements = new Map(), hitElements = new Map();
let hitRadius = 18;
function showHandles() {
const current = new Set();
for (const hnd of scene.handles ?? []) {
const k = hnd.parameter, p = props[k];
if (!p)
continue;
current.add(k);
let el = handleElements.get(k);
if (!el) {
el = ns('circle', { id: 'md-handle-' + k, 'data-handle': k, role: 'slider', tabindex: 0, fill: accent, 'fill-opacity': .85, stroke: paper, 'stroke-width': 1.5, cursor: 'grab', 'aria-label': p.label });
const target = ns('circle', { 'data-handle': k, fill: 'transparent', 'pointer-events': 'all', cursor: 'grab', 'aria-hidden': 'true' });
if (minimal) {
attr(el, { fill: accent, 'fill-opacity': .10, stroke: accent });
el.style.outline = 'none';
el.addEventListener('focus', () => selectParameter(k));
}
targets.append(target);
handles.append(el);
handleElements.set(k, el);
hitElements.set(k, target);
}
const keys = hnd.parameters ?? [k];
attr(el, { 'aria-label': keys.map(key => props[key].label).join(', '),
'aria-valuetext': keys.map(key => props[key].label + ' ' + state.params[key]).join(', '),
'aria-keyshortcuts': 'ArrowLeft ArrowRight ArrowUp ArrowDown' });
const highlighted = minimal && (el.hasAttribute('data-md-highlight') || active?.key === k);
attr(el, { cx: hnd.at[0], cy: hnd.at[1], r: (minimal ? 5.5 : 6) / state.zoom, 'stroke-width': (highlighted ? 2.5 : 1.5) / state.zoom, 'aria-valuemin': p.minimum, 'aria-valuemax': p.maximum, 'aria-valuenow': state.params[k] });
if (minimal)
attr(el, { 'fill-opacity': highlighted ? .30 : .10 });
attr(hitElements.get(k), { cx: hnd.at[0], cy: hnd.at[1], r: hitRadius / state.zoom });
}
for (const [k, el] of handleElements)
if (!current.has(k)) {
const t = hitElements.get(k);
handleElements.delete(k);
hitElements.delete(k);
el.remove();
t.remove();
}
}
function viewBox() {
const z = state.zoom, [ox, oy] = state.offset;
return [x0 + w / 2 + ox - w / (2 * z), y0 + h / 2 + oy - h / (2 * z), w / z, h / z];
}
function displayView() {
const box = viewBox();
viewport.setAttribute('viewBox', box.join(' '));
attr(hit, { x: box[0], y: box[1], width: box[2], height: box[3] });
showHandles();
objects.update(minimal ? (scene.objects ?? []) : [], state.params, state.zoom, hitRadius);
if (minimal) {
viewport.style.cursor = canOrbit || state.zoom > 1 ? 'grab' : clickStep || config.timeline ? 'pointer' : 'default';
const hints = ['Interactive diagram.'];
if (scene?.handles?.length)
hints.push('Drag points or use arrow keys on a focused handle.');
if (scene?.objects?.length)
hints.push('Hover, click or drag mathematical objects.');
if (canOrbit)
hints.push('Drag the background to rotate. Shift-drag to pan.');
if (clickStep)
hints.push('Click to advance, Shift-click to go back.');
else if (config.timeline)
hints.push('Click the background to play or pause.');
hints.push('Scroll or pinch to zoom. Escape to reset.');
if (config.timeline)
hints.push('Space to play or pause.');
viewport.setAttribute('aria-label', hints.join(' '));
}
}
function snapshot() { return { id: config.id, version: config.version, theme: config.theme, ...structuredClone(state) }; }
const copy = () => structuredClone(state), equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function record(before) { if (equal(before, state))
return; history.push(before); if (history.length > 60)
history.shift(); future.length = 0; showControls(); }
function apply(next, { recordChange = false, force = false, preview = false } = {}) {
const before = copy();
try {
const fast = (preview || liveSphere) && supportsPreview(config.id);
const redraw = force || !scene || fast !== displayedPreview || !equal(next.params, state.params);
if (redraw) {
const fresh = geometry(next.params, fast);
scene = fresh.scene;
if(art.firstElementChild!==fresh.el)art.replaceChildren(fresh.el);
displayedPreview = fast;
}
root.setAttribute('data-md-quality', liveSphere?'interactive':displayedPreview ? 'preview' : 'full');
state = next;
error = '';
displayView();
updatePlan();
motion?.refresh();
if (recordChange)
record(before);
showControls();
root.setAttribute('data-md-state', JSON.stringify(state));
if (root.mathDiagrams)
root.dispatchEvent(new CustomEvent('md-change', { detail: snapshot() }));
return true;
}
catch (e) {
report(String(e.message || e).slice(0, 92));
return false;
}
}
function alignUserProgress(next) {
if (minimal && config.timeline) {
const [key] = Object.keys(config.timeline.tracks);
if (next.params[key] !== state.params[key]) {
const t = (0, interaction_mjs_1.progressForValue)(config.timeline, next.params[key]);
if (t !== undefined)
next.progress = t;
}
}
return next;
}
function set(patch, recordChange = true) {
motion.pause();
if (!patch || typeof patch !== 'object' || Array.isArray(patch))
throw TypeError('Expected parameter object');
const next = copy();
for (const [k, v] of Object.entries(patch)) {
if (!Object.hasOwn(props, k)) {
report('Unknown parameter ' + k);
return false;
}
next.params[k] = v;
}
return apply(alignUserProgress(next), { recordChange });
}
function flush(preview = active?.type === 'orbit' || active?.type === 'slider' || active?.type === 'handle') { if (raf) {
cancelAnimationFrame(raf);
raf = 0;
} if (pending) {
const n = pending;
pending = null;
apply(n, { preview });
} }
function queue(n) { if (equal(n, pending ?? state)) return; pending = n; if (!raf)
raf = requestAnimationFrame(() => { raf = 0; flush(); }); }
function reset() { motion.pause(); flush(); apply(JSON.parse(original), { recordChange: true }); }
function undo() { motion.pause(); flush(); if (!history.length)
return; const before = copy(); if (apply(history.at(-1))) {
future.push(before);
history.pop();
showControls();
} }
function redo() { motion.pause(); flush(); if (!future.length)
return; const before = copy(); if (apply(future.at(-1))) {
history.push(before);
future.pop();
showControls();
} }
function coords(e, el = viewport) { const m = el.getScreenCTM(); if (!m)
return [0, 0]; const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()); return [p.x, p.y]; }
function zoomed(factor, anchor = [x0 + w / 2, y0 + h / 2], base = state) {
const n = structuredClone(base), z = clamp(base.zoom * factor, 1, 6), ratio = base.zoom / z;
n.zoom = z;
n.offset = base.offset.map((v, i) => { const c = (i ? y0 + h / 2 : x0 + w / 2) + v; return clamp(anchor[i] + (c - anchor[i]) * ratio - (i ? y0 + h / 2 : x0 + w / 2), -(i ? h : w) / 2, (i ? h : w) / 2); });
if (z === 1)
n.offset = [0, 0];
return n;
}
function changeView(f, e) { motion.pause(); flush(); apply(zoomed(f, e ? coords(e) : [x0 + w / 2 + state.offset[0], y0 + h / 2 + state.offset[1]]), { recordChange: true }); }
function slider(e) {
const k = controlsNames[selected], p = props[k];
if (!p)
return;
const t = clamp((coords(e, controls)[0] - 28) / (sliderRight - 28), 0, 1), n = copy();
const next = (0, handles_mjs_1.snap)(p.enum ? t * (p.enum.length - 1) : p.minimum + t * (p.maximum - p.minimum), p);
Object.assign(n.params, (0, handles_mjs_1.constrainPatch)(scene, { [k]: next }, props));
queue(alignUserProgress(n));
}
function begin(e, type, key, objectId) {
if (disposed || active || e.button > 0)
return;
const wasPlaying = !!motion.api?.playing;
motion.pause();
flush();
if (key)
selectParameter(key);
const pointer = coords(e), hnd = scene.handles?.find(h => h.parameter === key), obj = objectId && objects.get(objectId);
const grab = hnd && (obj?.grab === 'nearest' ? (0, objects_mjs_1.closestRegionPoint)(obj, pointer) : hnd.at);
active = { type, key, objectId, id: e.pointerId, before: copy(), start: coords(e, root), pointer, client: [e.clientX, e.clientY], moved: false, wasPlaying, shift: e.shiftKey, offset: grab ? pointer.map((v, i) => v - grab[i]) : [0, 0] };
if (minimal && type !== 'slider') {
cues.start(active);
if (type === 'object')
objects.focus(objectId, true);
else
(key ? handleElements.get(key) : viewport)?.focus({ preventScroll: true });
}
(type === 'slider' ? track : viewport).setPointerCapture(e.pointerId);
if (type === 'slider')
slider(e);
e.preventDefault();
}
bind(track, 'pointerdown', e => begin(e, 'slider'));
bind(track, 'pointermove', e => { if (active?.type === 'slider' && active.id === e.pointerId)
slider(e); });
function finish(e, cancel = false) {
const isPinch = active?.type === 'pinch' && pointers.has(e.pointerId);
pointers.delete(e.pointerId);
if (!active || (!isPinch && active.id !== e.pointerId))
return;
const a = active;
if (continuous && !cancel && !isPinch && a.type !== "object" && a.type !== "slider" && Number.isFinite(e.clientX) && (a.moved || e.clientX !== a.client[0] || e.clientY !== a.client[1])) move(e);
active = null;
flush();
for (const id of pointers.keys())
if (viewport.hasPointerCapture(id))
viewport.releasePointerCapture(id);
pointers.clear();
if (cancel)
apply(a.before);
else {
if (displayedPreview&&!liveSphere)
apply(copy());
record(a.before);
if (minimal && !a.moved && a.type === 'object' && Math.hypot(e.clientX - a.client[0], e.clientY - a.client[1]) < 6) {
activateObject(a.objectId);
}
else if (minimal && !a.moved && ['pan', 'orbit'].includes(a.type) &&
Math.hypot(e.clientX - a.client[0], e.clientY - a.client[1]) < 6) {
if (clickStep)
advance(a.shift ? -1 : 1);
else if (motion.api && !a.wasPlaying)
motion.api.play();
}
}
updatePlan();
showHandles();
if (a.type !== 'slider')
cues?.end(e, cancel);
}
for (const el of [track, viewport]) {
bind(el, 'pointerup', e => finish(e));
bind(el, 'pointercancel', e => finish(e, true));
bind(el, 'lostpointercapture', e => { if (e.target === el)
finish(e, true); });
}
function pair() { const [a, b] = [...pointers.values()]; if (!a || !b)
return null; return { distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)), center: { clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 } }; }
function locate(e, target = e.target) {
let key = target.getAttribute?.('data-handle') ?? undefined;
const id = minimal && target.getAttribute?.('data-md-object');
if (!key && id)
return { objectId: objects.pick(coords(e), id)?.id };
if (key) {
const [x, y] = coords(e), selectedName = minimal ? (preferredHandle ?? controlsNames[selected]) : controlsNames[selected];
const candidates = scene.handles.map(h => ({ h, d: Math.hypot(x - h.at[0], y - h.at[1]) })).sort((a, b) => a.d - b.d);
const best = candidates.find(({ h, d }) => d < candidates[0].d + .001 && (h.parameters ?? [h.parameter]).includes(selectedName));
key = (best ?? candidates[0]).h.parameter;
}
return { key };
}
const cues = minimal ? (0, discovery_mjs_1.discovery)({ root, viewport, ns, attr, bind, ink, paper, accent, props, objects, handles: handleElements,
locate, coords, showHandles, scene: () => scene, busy: () => !!active, cleanups }) : null;
bind(doc.defaultView, 'blur', () => {
if (active)
finish({ pointerId: active.id }, true);
cues?.clear();
});
bind(viewport, 'pointerdown', e => {
if (active?.type === 'slider' || e.button > 0)
return;
if (e.pointerType === 'touch') {
pointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
if (pointers.size === 2) {
flush();
const p = pair();
active = { type: 'pinch', id: e.pointerId, before: active?.before ?? copy(), base: copy(), distance: p.distance, anchor: coords(p.center) };
cues?.start(active);
viewport.setPointerCapture(e.pointerId);
e.preventDefault();
return;
}
if (pointers.size > 2) {
e.preventDefault();
return;
}
}
const { key, objectId } = locate(e), o = objectId && objects.get(objectId);
if (o?.drag !== undefined) {
begin(e, 'handle', o.drag, o.id);
return;
}
if (o?.patch) {
begin(e, 'object', undefined, o.id);
return;
}
begin(e, key ? 'handle' : canOrbit && !(minimal && e.shiftKey) ? 'orbit' : 'pan', key, objectId);
});
function move(e) {
if (pointers.has(e.pointerId))
pointers.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY });
if (active?.type === 'pinch') {
const p = pair();
if (p)
queue(zoomed(p.distance / active.distance, active.anchor, active.base));
return;
}
if (!active) {
cues?.hover(e);
return;
}
if (active.id !== e.pointerId || active.type === 'slider')
return;
const a = active, n = copy(), [px, py] = coords(e, root), dx = px - a.start[0], dy = py - a.start[1];
if (Math.hypot(e.clientX - a.client[0], e.clientY - a.client[1]) >= 6)
a.moved = true;
if (a.type === 'object' || (minimal && !a.moved && a.type !== 'handle'))
return;
if (a.type === 'handle') {
const hnd = scene.handles?.find(h => h.parameter === a.key);
if (!hnd)
return;
try {
const point = coords(e).map((v, i) => v - a.offset[i]);
if (!cues)
Object.assign(n.params, (0, handles_mjs_1.handlePatch)(hnd, point, props));
else {
let raw;
const input = { ...hnd, constrain: undefined, fromPoint: p => (raw = hnd.fromPoint(p)) };
const patch = (0, handles_mjs_1.handlePatch)(input, point, props, continuous);
cues.snap(patch, raw, e.altKey, continuous);
Object.assign(n.params, (0, handles_mjs_1.constrainPatch)({ handles: [hnd] }, patch, props));
}
}
catch (error) {
report(error.message);
return;
}
}
else if (a.type === 'orbit') {
n.params.azimuth = (0, handles_mjs_1.snap)(((a.before.params.azimuth - dx * .012 + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI, props.azimuth, continuous);
n.params.elevation = (0, handles_mjs_1.snap)(a.before.params.elevation + dy * .01, props.elevation, continuous);
}
else if (n.zoom > 1)
n.offset = a.before.offset.map((v, i) => clamp(v - (i ? dy : dx) / n.zoom, -(i ? h : w) / 2, (i ? h : w) / 2));
queue(alignUserProgress(n));
}
bind(viewport, 'pointermove', move);
function activateObject(id) {
const o = objects.get(id), patch = o && (0, objects_mjs_1.objectPatch)(o, state.params);
if (patch)
set(patch);
}
bind(viewport, 'wheel', e => {
if (active)
return;
const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? (doc.defaultView.innerHeight || 600) : 1);
if (!delta)
return;
const factor = Math.exp(clamp(-delta * .002, -.5, .5));
if (minimal && clamp(state.zoom * factor, 1, 6) === state.zoom)
return;
e.preventDefault();
changeView(factor, e);
}, { passive: false });
function fit() { motion.pause(); flush(); apply({ ...copy(), zoom: 1, offset: [0, 0] }, { recordChange: true }); }
function advance(direction) { if (clickStep)
set({ [clickStep]: (0, interaction_mjs_1.cycleStep)(props[clickStep], state.params[clickStep], direction) }); }
if (minimal && !clickStep && !config.timeline)
bind(viewport, 'dblclick', e => { if (!e.target.getAttribute?.('data-handle') && !e.target.getAttribute?.('data-md-object')) {
fit();
e.preventDefault();
} });
function adjust(k, v) { set((0, handles_mjs_1.constrainPatch)(scene, { [k]: (0, handles_mjs_1.snap)(v, props[k]) }, props)); }
function step(k, d) { const p = props[k]; if (!p)
return; adjust(k, (p.enum ? p.enum.indexOf(state.params[k]) : state.params[k]) + d * (p.enum ? 1 : p.step)); }
bind(track, 'keydown', e => {
const k = controlsNames[selected];
if (!k)
return;
if (['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp'].includes(e.key)) {
step(k, e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 1);
e.preventDefault();
}
else if (e.key === 'Home' || e.key === 'End') {
const p = props[k];
adjust(k, p.enum ? (e.key === 'Home' ? 0 : p.enum.length - 1) : e.key === 'Home' ? p.minimum : p.maximum);
e.preventDefault();
}
});
bind(viewport, 'keydown', e => {
const k = e.target.getAttribute?.('data-handle'), d = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : 0;
if (minimal && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
e.shiftKey ? redo() : undo();
e.preventDefault();
return;
}
if (minimal && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
redo();
e.preventDefault();
return;
}
const objectId = minimal ? e.target.getAttribute?.('data-md-object') : null;
if (objectId && ['Enter', ' '].includes(e.key)) {
objects.keyboardFocus(objectId);
if (!e.repeat)
activateObject(objectId);
e.preventDefault();
e.stopPropagation();
return;
}
if (k && d) {
const hnd = scene.handles.find(h => h.parameter === k);
const key = (e.key === 'ArrowUp' || e.key === 'ArrowDown') ? (hnd?.parameters?.[1] ?? k) : k;
selectParameter(key);
step(key, d);
e.preventDefault();
}
else if (canOrbit && d) {
step(e.key === 'ArrowLeft' || e.key === 'ArrowRight' ? 'azimuth' : 'elevation', d * 5);
e.preventDefault();
}
else if (minimal && clickStep && d) {
advance(d);
e.preventDefault();
}
else if (minimal && (e.key === ' ' || e.key === 'Enter')) {
if (!e.repeat) {
if (e.key === 'Enter' && clickStep)
advance(e.shiftKey ? -1 : 1);
else if (motion.api)
motion.api.playing ? motion.api.pause() : motion.api.play();
else if (clickStep)
advance(e.shiftKey ? -1 : 1);
}
if (clickStep || motion.api)
e.preventDefault();
}
else if (minimal && e.key === '0') {
fit();
e.preventDefault();
}
else if (e.key === '+' || e.key === '=') {
changeView(1.25);
e.preventDefault();
}
else if (e.key === '-') {
changeView(.8);
e.preventDefault();
}
else if (e.key === 'Escape') {
reset();
e.preventDefault();
}
});
if (!apply(copy(), { force: true })) {
for (const f of cleanups)
f();
throw Error(error);
}
motion = (0, timeline_mjs_1.createTimeline)({ config, controls, ns, bind, attr, button, copy, apply, record, accent, ink, paper, report, coords, busy: () => !!active });
const poster = root.querySelector('#md-poster');
poster.setAttribute('display', 'none');
root.setAttribute('viewBox', [x0, y0, w, h + bar].join(' '));
root.setAttribute('width', '100%');
root.setAttribute('height', '100%');
root.append(viewport, controls);
if (minimal)
root.append(status);
const priorStyle = root.getAttribute('style');
root.style.touchAction = 'none';
root.style.backgroundColor = paper;
root.style.userSelect = 'none';
function layoutControls() {
const narrow = root.getBoundingClientRect().width < 480;
const toolbar = minimal ? (controlsNames.length ? (narrow ? 110 : 68) : 0) : (narrow ? 201 : 100);
sliderRight = minimal ? 492 : narrow ? 492 : 260;
const timelineHeight = motion.layout(narrow, toolbar, { visible: plan.timeline, compact: minimal });
bar = (toolbar + timelineHeight) * scale;
attr(root, { viewBox: [x0, y0, w, h + bar].join(' ') });
attr(controls.firstChild, { height: bar / scale });
if (minimal) {
if (bar > 0 && !controls.isConnected)
root.insertBefore(controls, status);
else if (!bar)
controls.remove();
controls.children[1].setAttribute('display', 'none');
for (const id of ['minus', 'plus', 'undo', 'redo', 'reset'])
buttons[id].setAttribute('display', 'none');
}
const screenScale = Math.abs(root.getScreenCTM()?.a) || 1;
hitRadius = Math.max(18, 22 / screenScale);
showHandles();
objects.update(minimal ? (scene.objects ?? []) : [], state.params, state.zoom, hitRadius);
const buttonLayout = (id, x, y, width, height, font) => { const b = buttons[id]; attr(b, { transform: 'translate(' + x + ' ' + y + ')', 'font-size': font }); attr(b.firstChild, { width, height }); attr(b.lastChild, { x: width / 2, y: height / 2 + font * .35 }); };
buttonLayout('previous', 12, 4, narrow ? 64 : 36, narrow ? 58 : 32, narrow ? 23 : 15);
buttonLayout('next', narrow ? 81 : 53, 4, narrow ? 64 : 36, narrow ? 58 : 32, narrow ? 23 : 15);
attr(label, { y: narrow ? 40 : 23, 'font-size': narrow ? 18 : 16 });
attr(value, { y: narrow ? 40 : 23, 'font-size': narrow ? 18 : 15 });
const cy = narrow ? 86 : 52;
attr(track.firstChild, { x: 12, y: narrow ? 64 : 32, width: minimal || narrow ? 496 : 264, height: narrow ? 44 : minimal ? 36 : 48 });
attr(track.children[1], { d: 'M28 ' + cy + 'H' + sliderRight });
attr(track.lastChild, { cy, r: narrow ? 9 : 7 });
const row = narrow ? 111 : 36;
[['minus', 280, 35, 12, 76], ['plus', 320, 35, 93, 76], ['undo', 360, 35, 174, 76], ['redo', 400, 35, 255, 76], ['reset', 440, 68, 336, 172]].forEach(([id, x, bw, nx, nw]) => buttonLayout(id, narrow ? nx : x, row, narrow ? nw : bw, narrow ? 60 : 32, narrow ? 20 : 15));
attr(status, { y: narrow ? 193 : 93, 'font-size': narrow ? 14 : 11 });
showControls();
}
bind(doc.defaultView, 'resize', layoutControls);
layoutReady = true;
layoutControls();
function exportSVG({ view = true } = {}) {
flush();
const xml = (0, render_mjs_1.svg)(recipe(config.id, state.params, config.theme), { theme: config.theme, prefix: 'export' });
if (!view)
return xml;
const box = viewBox(), [x, y, width, height] = box;
const parsed = new DOMParser().parseFromString(xml, 'image/svg+xml');
if (parsed.querySelector('parsererror'))
throw Error('Invalid generated SVG');
const nested = doc.importNode(parsed.documentElement, true);
attr(nested, { x: x0, y: y0, width: w, height: h });
const outer = ns('svg', { role: 'img', width: w, height: h, viewBox: box.join(' ') });
outer.append(ns('title', {}, spec.title), ns('desc', {}, spec.description), ns('rect', { x, y, width, height, fill: paper }), nested);
return new XMLSerializer().serializeToString(outer);
}
const api = { ...cues?.api, historyState: () => ({ undo: history.length, redo: future.length }), timeline: motion.api, snapshot: () => { flush(); return snapshot(); }, set, reset, undo, redo, exportSVG, restore(saved) {
motion.pause();
flush();
if (!saved || saved.id !== config.id || saved.version !== config.version || saved.theme !== config.theme || !Number.isFinite(saved.zoom) || saved.zoom < 1 || saved.zoom > 6 || !Array.isArray(saved.offset) || saved.offset.length !== 2 || !saved.offset.every(Number.isFinite) || !saved.params || typeof saved.params !== 'object' || Array.isArray(saved.params))
return false;
if (saved.offset.some((v, i) => Math.abs(v) > (i ? h : w) / 2) || Object.keys(saved.params).sort().join() !== Object.keys(initial).sort().join())
return false;
const progress = saved.progress ?? 0;
if (config.timeline && (!Number.isFinite(progress) || progress < 0 || progress > 1))
return false;
return apply({ params: structuredClone(saved.params), zoom: saved.zoom, offset: [...saved.offset], ...(config.timeline ? { progress } : {}) }, { recordChange: true });
}, destroy() {
if (disposed)
return;
disposed = true;
motion.destroy();
flush();
if (priorStyle === null)
root.removeAttribute('style');
else
root.setAttribute('style', priorStyle);
for (const f of cleanups)
f();
viewport.remove();
controls.remove();
if (minimal)
status.remove();
poster.removeAttribute('display');
root.removeAttribute('data-md-status');
attr(root, { viewBox: config.viewBox.join(' '), width: w, height: h });
root.removeAttribute('data-md-ready');
root.removeAttribute('data-md-state');
root.removeAttribute('data-md-quality');
delete root.mathDiagrams;
} };
root.mathDiagrams = api;
root.setAttribute('data-md-ready', '1');
return api;
}

}
