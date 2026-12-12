function(require,module,exports){
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeTimeline = normalizeTimeline;
exports.sampleTimeline = sampleTimeline;
exports.createTimeline = createTimeline;
const clamp01 = x => Math.max(0, Math.min(1, x));
const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
function normalizeTimeline(input, props) {
if (input === undefined)
return undefined;
if (!object(input))
throw TypeError('Expected a timeline object');
for (const k of Object.keys(input)) {
if (!['duration', 'loop', 'autoplay', 'tracks', 'easing'].includes(k))
throw RangeError('Unknown timeline option ' + k);
}
const { duration = 4, loop = false, autoplay = false, easing = 'linear', tracks } = input;
if (!Number.isFinite(duration) || duration <= 0 || !Number.isFinite(duration * 1000))
throw RangeError('Invalid timeline duration');
if (typeof loop !== 'boolean' || typeof autoplay !== 'boolean')
throw TypeError('Timeline loop and autoplay must be booleans');
if (!['linear', 'cosine'].includes(easing))
throw RangeError('Unknown timeline easing');
if (!object(tracks) || !Object.keys(tracks).length)
throw TypeError('Expected at least one timeline track');
const result = { duration, loop, autoplay, easing, tracks: {}, steps: {} };
for (const [key, values] of Object.entries(tracks)) {
if (!Object.hasOwn(props, key) || key === '__proto__')
throw RangeError('Unknown timeline parameter ' + key);
if (!Array.isArray(values) || values.length < 2)
throw TypeError('Expected at least two keyframes for ' + key);
const p = props[key], integer = p.type === 'integer';
for (const v of values) {
if (p.enum ? !p.enum.includes(v) : !Number.isFinite(v) || v < p.minimum || v > p.maximum ||
(integer && (!Number.isInteger(v) || (v - p.minimum) % p.step !== 0)))
throw RangeError('Invalid timeline value for ' + key);
}
result.tracks[key] = [...values];
if (integer)
result.steps[key] = p.step;
}
return result;
}
function sampleTimeline(timeline, progress) {
if (!Number.isFinite(progress) || progress < 0 || progress > 1)
throw RangeError('Timeline progress must be in [0,1]');
const patch = {};
for (const [name, keys] of Object.entries(timeline.tracks)) {
const position = progress * (keys.length - 1), i = Math.floor(position), u = position - i;
const a = keys[i], b = keys[i + 1];
if (!u || a === b) {
patch[name] = a;
continue;
}
if (typeof a !== 'number') {
patch[name] = u < .5 ? a : b;
continue;
}
const t = timeline.easing === 'cosine' && u !== .5 ? (1 - Math.cos(Math.PI * u)) / 2 : u;
const value = (1 - t) * a + t * b, step = timeline.steps?.[name];
const v = step ? a + step * Math.round((value - a) / step) : value;
patch[name] = Math.max(Math.min(a, b), Math.min(Math.max(a, b), v));
}
return patch;
}
function createTimeline({ config, controls, ns, bind, attr, button, copy, apply, record, accent, ink, paper, report, coords, busy = () => false }) {
const timeline = config.timeline;
if (!timeline)
return { layout: () => 0, refresh() { }, pause() { }, destroy() { } };
const doc = controls.ownerDocument, win = doc.defaultView;
const reduced = win.matchMedia?.('(prefers-reduced-motion: reduce)');
const { duration } = timeline;
let playing = false, disposed = false, frame = null, before = null, pointer = null;
let start, origin, pending, left, right, cy;
const toggle = button('play', 'Play', 0, 0, 72, () => playing ? pause() : play(), 'Play animation');
const restart = button('replay', 'Replay', 0, 0, 72, replay, 'Replay from start');
const slider = ns('g', { id: 'md-time', role: 'slider', tabindex: 0, cursor: 'ew-resize',
'aria-label': 'Animation time', 'aria-valuemin': 0, 'aria-valuemax': 1 });
slider.style.touchAction = 'none';
const hit = ns('rect', { fill: 'transparent' });
const track = ns('path', { stroke: ink, 'stroke-width': 3, 'stroke-opacity': .24 });
const fill = ns('path', { stroke: accent, 'stroke-width': 3 });
const knob = ns('circle', { id: 'md-time-knob', fill: accent, stroke: paper, 'stroke-width': 1.5 });
const timer = ns('text', { x: 505, 'text-anchor': 'end', 'aria-hidden': 'true' });
timer.style.fontVariantNumeric = 'tabular-nums';
slider.append(hit, track, fill, knob);
controls.append(slider, timer);
const progress = () => copy().progress ?? 0;
const format = t => t.toFixed(duration < 1 ? 2 : duration < 100 ? 1 : 0);
function refresh() {
const t = progress(), x = left + (right - left) * t, elapsed = format(t * duration);
attr(knob, { cx: x });
attr(fill, { d: 'M' + left + ' ' + cy + 'H' + x });
const readout = duration >= 1000 || duration < .01 ? Math.round(t * 100) + '%' : elapsed + ' / ' + format(duration) + ' s';
attr(slider, { 'aria-valuenow': t, 'aria-valuetext': readout });
timer.textContent = readout;
const action = playing ? 'Pause' : 'Play';
if (toggle.lastChild.textContent !== action)
toggle.lastChild.textContent = action;
attr(toggle, { 'aria-label': action + ' animation' });
}
function layout(narrow, y, { visible = true, compact = false } = {}) {
const height = narrow ? 60 : 34, font = narrow ? 20 : 15;
for (const el of [toggle, slider, timer])
attr(el, { display: visible ? 'inline' : 'none' });
attr(restart, { display: visible && !compact ? 'inline' : 'none' });
const size = (el, x, width) => {
attr(el, { transform: 'translate(' + x + ' ' + (y + 8) + ')', 'font-size': font });
attr(el.firstChild, { width, height });
attr(el.lastChild, { x: width / 2, y: height / 2 + font * .35 });
};
size(toggle, 12, narrow ? 86 : 70);
size(restart, narrow ? 106 : 89, narrow ? 94 : 74);
left = compact ? (narrow ? 123 : 104) : (narrow ? 222 : 186);
right = narrow ? 370 : 396;
cy = y + 8 + height / 2;
attr(hit, { x: left - 15, y: y + 3, width: right - left + 30, height: height + 10 });
attr(track, { d: 'M' + left + ' ' + cy + 'H' + right });
attr(knob, { cy, r: narrow ? 9 : 7 });
attr(timer, { y: cy + (narrow ? 6 : 5), 'font-size': narrow ? 17 : 14 });
refresh();
return visible ? height + 16 : 0;
}
function cancelFrame() {
if (frame !== null)
win.cancelAnimationFrame(frame);
frame = null;
}
function draw(t, preview) {
const next = copy();
Object.assign(next.params, sampleTimeline(timeline, t));
next.progress = t;
return apply(next, { preview });
}
function finish({ cancel = false, invalid = false } = {}) {
cancelFrame();
playing = false;
const id = pointer;
pointer = null;
if (id !== null && slider.hasPointerCapture(id))
slider.releasePointerCapture(id);
if (!before)
return;
if (cancel)
apply(before);
else {
if (!apply(copy())) {
apply(before);
invalid = true;
}
record(before);
}
before = null;
if (invalid)
report('Animation stopped at an invalid frame.');
refresh();
}
function pause() { finish(); }
function tick(time) {
frame = null;
if (!playing)
return;
const t = origin + Math.max(0, time - start) / (1000 * duration);
const end = t >= 1 && !timeline.loop;
if (!draw(end ? 1 : t % 1, !end)) {
finish({ invalid: true });
return;
}
if (end)
finish();
else
frame = win.requestAnimationFrame(tick);
}
function play(restart = false) {
if (disposed || busy() || pointer !== null)
return false;
if (playing && !restart)
return true;
pause();
before = copy();
origin = restart || progress() >= 1 ? 0 : progress();
playing = true;
start = win.performance.now();
if (!draw(origin, true)) {
finish({ invalid: true });
return false;
}
frame = win.requestAnimationFrame(tick);
return true;
}
function replay() { return play(true); }
function seek(t) {
if (disposed || busy() || !Number.isFinite(t) || t < 0 || t > 1)
return false;
pause();
const previous = copy();
if (!draw(t, false))
return false;
record(previous);
return true;
}
function scrub(e) {
pending = clamp01((coords(e, controls)[0] - left) / (right - left));
if (frame === null)
frame = win.requestAnimationFrame(() => {
frame = null;
if (!draw(pending, true))
finish({ invalid: true });
});
}
bind(slider, 'pointerdown', e => {
if (e.button > 0 || busy() || pointer !== null)
return;
pause();
before = copy();
pointer = e.pointerId;
slider.setPointerCapture(pointer);
scrub(e);
e.preventDefault();
});
bind(slider, 'pointermove', e => { if (pointer === e.pointerId)
scrub(e); });
bind(slider, 'pointerup', e => {
if (pointer !== e.pointerId)
return;
cancelFrame();
const t = clamp01((coords(e, controls)[0] - left) / (right - left));
finish({ invalid: !draw(t, false) });
});
for (const type of ['pointercancel', 'lostpointercapture']) {
bind(slider, type, e => { if (pointer === e.pointerId)
finish({ cancel: true }); });
}
bind(slider, 'focus', () => attr(knob, { stroke: ink }));
bind(slider, 'blur', () => attr(knob, { stroke: paper }));
bind(slider, 'keydown', e => {
const steps = { ArrowLeft: -.01, ArrowDown: -.01, ArrowRight: .01, ArrowUp: .01, PageUp: .1, PageDown: -.1 };
if (Object.hasOwn(steps, e.key))
seek(clamp01(+(progress() + steps[e.key]).toFixed(8)));
else if (e.key === 'Home' || e.key === 'End')
seek(e.key === 'Home' ? 0 : 1);
else if (e.key === 'Escape')
finish({ cancel: pointer !== null });
else if (e.key === ' ' || e.key === 'Enter') {
if (!e.repeat)
playing ? pause() : play();
}
else
return;
e.preventDefault();
e.stopPropagation();
});
if (reduced?.addEventListener)
bind(reduced, 'change', e => { if (e.matches)
pause(); });
bind(doc, 'visibilitychange', () => { if (doc.hidden)
pause(); });
if (timeline.autoplay && !reduced?.matches && !doc.hidden)
frame = win.requestAnimationFrame(() => { frame = null; play(); });
return {
api: { play: () => play(), pause, seek, replay, get progress() { return progress(); }, get playing() { return playing; } },
layout, refresh, pause, destroy() { disposed = true; playing = false; before = null; cancelFrame(); }
};
}

}
