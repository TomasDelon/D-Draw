function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.discovery = discovery;
function discovery({ root, viewport, ns, attr, bind, ink, paper, accent, props, objects, handles, locate, coords, showHandles, scene, busy, cleanups }) {
const doc = root.ownerDocument;
const style = ns('style', {}, `
    [data-md-discovery] #md-handles > circle,
    [data-md-discovery] #md-objects > g > :first-child{opacity:1}
    [data-md-discovery="idle"] #md-handles > circle,
    [data-md-discovery="idle"] #md-objects > g > :first-child{opacity:0}
    [data-md-discovery] #md-objects > g > [stroke-opacity="0"]{stroke-opacity:.19}
    [data-md-discovery] [data-handle],[data-md-discovery] [data-md-object],
    [data-md-discovery] #md-hit{cursor:var(--md-cursor,inherit)}
    [data-md-discovery][data-md-snap] #md-handles > [data-md-highlight]{fill-opacity:.72}
    @media(prefers-reduced-motion:no-preference){
      [data-md-discovery] #md-handles > circle,[data-md-discovery] #md-objects > g > :first-child{
        transition:opacity 150ms,stroke-opacity 150ms,fill-opacity 150ms}
    }`);
const tip = ns('g', { id: 'md-tooltip', visibility: 'hidden', 'pointer-events': 'none', 'aria-hidden': 'true'});
const box = ns('rect', { height: 26, rx: 6, fill: ink, opacity: .95 });
const text = ns('text', { x: 9, y: 17, fill: paper, 'font-size': 12, 'font-family': 'system-ui,sans-serif'});
tip.append(box, text);
viewport.append(style, tip);
viewport.setAttribute('data-md-discovery', 'idle');
let delay, linger, hints = true, last = { mode: 'idle'}, anchors = {}, current, linked = false;
function hide() {
clearTimeout(delay);
tip.setAttribute('visibility', 'hidden');
}
cleanups.push(() => { clearTimeout(linger); hide(); });
function tooltip(label, event) {
if (!label || !hints)
return;
delay = setTimeout(() => {
if (!viewport.isConnected)
return;
const m = viewport.getScreenCTM();
if (!m)
return;
const unit = 1 / (Math.hypot(m.a, m.b) || 1), v = viewport.viewBox.baseVal;
const [x, y] = coords(event), max = v.width / unit - 16;
if (max < 75 || v.height / unit < 76)
return;
text.textContent = label;
let width = text.getComputedTextLength() + 18;
if (width > max) {
let count = Math.floor(label.length * (max - 25) / width);
do {
text.textContent = label.slice(0, count--) + '…';
width = text.getComputedTextLength() + 18;
} while (width > max && count > 0);
}
const left = Math.min(v.x + v.width - (width + 8) * unit, Math.max(v.x + 8 * unit, x - width * unit / 2));
const top = y - v.y < 50 * unit ? y + 20 * unit : y - 44 * unit;
attr(box, { width });
attr(tip, { visibility: 'visible', transform: 'translate('+ left + ' '+ top + ') scale('+ unit + ')'});
}, 430);
}
function cursor(key, o) {
if (o && o.drag === undefined)
return o.patch ? 'pointer': 'help';
const h = scene().handles?.find(h => h.parameter === key);
if (!h)
return '';
if (!h.parameters || h.parameters.length === 1) {
try {
const [x, y] = h.at, t = h.fromPoint(h.at);
const dx = h.fromPoint([x + 1, y]) - t, dy = h.fromPoint([x, y + 1]) - t;
if (dx && dy === 0)
return 'ew-resize';
if (dy && dx === 0)
return 'ns-resize';
}
catch { }
}
return 'grab';
}
function paint(mode, { key, objectId } = {}, event) {
const o = objects.get(objectId), handle = key ?? o?.drag, marker = handles.get(handle);
const label = o?.label ?? marker?.getAttribute('aria-label') ?? '';
if (current === marker && last.mode === mode && last.object === objectId && last.label === label)
return;
clearTimeout(linger);
hide();
if (last.mode === 'keyboard'&& mode !== 'keyboard')
objects.keyboardFocus(undefined);
if (current !== marker) {
current?.removeAttribute('data-md-highlight');
current = marker;
current?.setAttribute('data-md-highlight', '');
showHandles();
}
objects.hover(objectId);
attr(viewport, { 'data-md-discovery': mode });
viewport.style.outline = mode === 'keyboard'&& doc.activeElement === viewport ? '1px dashed '+ accent : 'none';
let shape = cursor(handle, o);
if (mode === 'drag'&& (shape === 'grab'|| !shape && viewport.style.cursor === 'grab'))
shape = 'grabbing';
viewport.style.setProperty('--md-cursor', shape);
if (event && (mode === 'hover'|| mode === 'keyboard'))
tooltip(o || !label ? label : (mode === 'keyboard'? 'Arrows · ': 'Drag · ') + label, event);
last = { handle, object: objectId, label, mode };
if (!linked)
root.dispatchEvent(new CustomEvent('md-target', { detail: { ...last } }));
}
function hover(e, target = e.target) {
if (busy() || e.pointerType === 'touch')
return;
linked = false;
if (!target || !viewport.contains(target)) {
paint('idle');
return;
}
paint('hover', locate(e, target), e);
}
function keyboard(target) {
if (busy())
return;
linked = false;
const r = target.getBoundingClientRect();
paint('keyboard', { key: target.getAttribute('data-handle') ?? undefined,
objectId: target.getAttribute('data-md-object') ?? undefined }, { clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 });
}
bind(viewport, 'pointerenter', e => hover(e));
bind(viewport, 'pointerleave', e => { if (!busy() && e.pointerType !== 'touch'&& last.mode === 'hover')
paint('idle'); });
bind(viewport, 'focusin', e => keyboard(e.target));
bind(viewport, 'focusout', () => { if (last.mode === 'keyboard')
paint('idle'); });
bind(viewport, 'keydown', e => { keyboard(e.target); hide(); });
bind(viewport, 'wheel', hide, { passive: true });
bind(doc.defaultView, 'resize', hide);
function clear() { linked = false; hide(); paint('idle'); }
return { hover, clear,
start(a) {
linked = false;
hide();
paint('drag', a);
},
end(e, cancel) {
viewport.removeAttribute('data-md-snap');
if (cancel) {
clear();
return;
}
if (e.pointerType === 'touch') {
paint('touch', { key: last.handle, objectId: last.object });
linger = setTimeout(clear, 1500);
}
else
hover(e, doc.elementFromPoint(e.clientX, e.clientY));
},
snap(patch, raw, bypass, continuous) {
let key;
if (!bypass)
for (const [i, k] of Object.keys(patch).entries()) {
if (!Object.hasOwn(anchors, k))
continue;
const v = Array.isArray(raw) ? raw[i] : raw;
const radius = (props[k].maximum - props[k].minimum) * .015;
let delta = radius, target;
for (const t of anchors[k]) {
const d = Math.abs(t - v);
if (d <= delta) { delta = d; target = t; }
}
if (target !== undefined) {
const x = continuous && props[k].type === 'number' && radius > 0 ? Math.max(0, (delta / radius - .4) / .6) : 0;
patch[k] = target + (patch[k] - target) * x * x * (3 - 2 * x);
if (x === 0) key = k;
}
}
if (key)
viewport.setAttribute('data-md-snap', key);
else
viewport.removeAttribute('data-md-snap');
},
api: {
setHints(value) { hints = !!value; if (!hints)
hide(); },
highlight({ handle, object } = {}) {
if (busy())
return;
if (!handle && !object) {
if (linked) {
paint('idle');
linked = false;
if (viewport.contains(doc.activeElement) && doc.activeElement.matches(':focus-visible'))
keyboard(doc.activeElement);
}
return;
}
if (handle && !handles.has(handle) || object && !objects.get(object))
return false;
linked = true;
paint('linked', { key: handle, objectId: object });
return true;
},
setSnapPoints(entries = {}) {
if (!entries || typeof entries !== 'object'|| Array.isArray(entries))
throw TypeError('Expected snap points by parameter');
for (const [k, values] of Object.entries(entries)) {
const p = props[k];
if (!Object.hasOwn(props, k) || p.enum || !Array.isArray(values) || values.some(v => !Number.isFinite(v) ||
v < p.minimum || v > p.maximum || p.type === 'integer'&& (!Number.isInteger(v) || (v - p.minimum) % p.step !== 0)))
throw RangeError('Invalid snap points for '+ k);
}
anchors = structuredClone(entries);
}
}
};
}

}
