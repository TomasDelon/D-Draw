'use strict';

// Numerical analysis of the same bounded expressions accepted by lab plots.
const api = require('./lab-api.cjs')('light');

function calculus(source, domain, options = {}) {
  if (!Array.isArray(domain) || domain.length !== 2 || !domain.every(Number.isFinite) || !(domain[0] < domain[1]))
    throw new RangeError('domain must be an increasing pair of finite numbers');
  const [a, b] = domain, width = b - a;
  if (!Number.isFinite(width)) throw new RangeError('domain width must be finite');
  const samples = options.samples ?? 512;
  if (!Number.isInteger(samples) || samples < 32 || samples > 8192) throw new RangeError('samples must be an integer from 32 to 8192');
  const watch = [], f = api.expr(source, ['x'], watch), step = width / samples;
  const gaps = [];
  function addGap(x, reason) {
    if (!gaps.some(g => Math.abs(g.x - x) <= step * 1e-5)) gaps.push({ x, reason });
  }
  for (let i = 0; i < samples; i++) {
    const l = a + i * step, r = i === samples - 1 ? b : a + (i + 1) * step;
    for (const w of watch) {
      const x = api.zeroBetween(w, l, r);
      if (x !== null) addGap(x, 'denominator or tangent singularity');
    }
    if (!Number.isFinite(f(l))) addGap(l, 'non-finite expression');
  }
  if (!Number.isFinite(f(b))) addGap(b, 'non-finite expression');
  gaps.sort((u, v) => u.x - v.x);
  function crosses(l, r) { return gaps.some(g => g.x >= l && g.x <= r); }
  function derivative(x) {
    if (!Number.isFinite(x) || x < a || x > b) throw new RangeError('point must lie in the domain');
    const y = f(x), h = Math.min(step / 4, (x - a) / 2, (b - x) / 2);
    if (!Number.isFinite(y) || !(h > 0) || crosses(x - h, x + h)) return { value: null, error: null, diagnostic: 'Derivative unavailable at a boundary or gap' };
    const slope = d => (f(x + d) - f(x - d)) / (2 * d);
    const left = (y - f(x - h / 2)) / (h / 2), right = (f(x + h / 2) - y) / (h / 2);
    const p = slope(h), q = slope(h / 2), error = Math.abs(q - p) / 3;
    if (![p, q, left, right].every(Number.isFinite) || Math.abs(left - right) > 1e-3 * (1 + Math.abs(q)))
      return { value: null, error: null, diagnostic: 'Derivative is numerically uncertain or not differentiable' };
    return { value: q + (q - p) / 3, error, diagnostic: null };
  }
  function tangent(x) {
    const d = derivative(x), y = f(x);
    return { x, y: Number.isFinite(y) ? y : null, slope: d.value, intercept: d.value === null ? null : y - d.value * x, error: d.error, diagnostic: d.diagnostic };
  }
  function bisect(fn, l, r) {
    let fl = fn(l);
    for (let i = 0; i < 50; i++) {
      const m = (l + r) / 2, fm = fn(m);
      if (!Number.isFinite(fm)) return null;
      if (fm === 0) return m;
      if (Math.sign(fm) === Math.sign(fl)) { l = m; fl = fm; } else r = m;
    }
    return (l + r) / 2;
  }
  function roots() {
    const out = [];
    function add(x) { if (x !== null && !crosses(x, x) && !out.some(v => Math.abs(v - x) < step * 1e-4)) out.push(x); }
    for (let i = 0; i < samples; i++) {
      const l = a + i * step, r = i === samples - 1 ? b : a + (i + 1) * step, fl = f(l), fr = f(r);
      if (Number.isFinite(fl) && fl === 0) add(l);
      if (Number.isFinite(fl) && Number.isFinite(fr) && fl * fr < 0 && !crosses(l, r)) add(bisect(f, l, r));
    }
    if (f(b) === 0) add(b);
    // Even-multiplicity roots may occur at stationary points.
    for (const p of extrema()) if (Math.abs(p.y) <= 1e-9 * (1 + Math.abs(f(Math.max(a, p.x - step))) + Math.abs(f(Math.min(b, p.x + step))))) add(p.x);
    return { values: out.sort((x, y) => x - y), diagnostic: 'Sampled search may miss roots or gaps' };
  }
  function extrema() {
    const out = [];
    for (let i = 1; i < samples; i++) {
      const x = a + i * step, l = x - step, r = x + step, yl = f(l), y = f(x), yr = f(r);
      if (![yl, y, yr].every(Number.isFinite) || crosses(l, r)) continue;
      const min = y <= yl && y <= yr && (y < yl || y < yr), max = y >= yl && y >= yr && (y > yl || y > yr);
      if (!min && !max) continue;
      let lo = l, hi = r;
      for (let j = 0; j < 60; j++) {
        const u = lo + (hi - lo) / 3, v = hi - (hi - lo) / 3;
        if ((f(u) < f(v)) === min) hi = v; else lo = u;
      }
      const at = (lo + hi) / 2;
      if (!out.some(p => Math.abs(p.x - at) < step * 1e-3)) out.push({ x: at, y: f(at), kind: min ? 'min' : 'max' });
    }
    return out;
  }
  function integral(from = a, to = b) {
    if (![from, to].every(Number.isFinite) || from < a || from > b || to < a || to > b) throw new RangeError('integration limits must lie in the domain');
    if (from === to) return { value: 0, error: 0, diagnostic: null };
    const sign = from < to ? 1 : -1, l = Math.min(from, to), r = Math.max(from, to);
    if (crosses(l, r)) return { value: null, error: null, diagnostic: 'Integral crosses a detected gap' };
    function simpson(n) {
      const h = (r - l) / n; let sum = 0;
      for (let i = 0; i <= n; i++) { const y = f(i === n ? r : l + i * h); if (!Number.isFinite(y)) return null; sum += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * y; }
      return sum * h / 3;
    }
    const coarse = simpson(samples % 2 ? samples + 1 : samples), fine = simpson((samples % 2 ? samples + 1 : samples) * 2);
    if (coarse === null || fine === null || !Number.isFinite(coarse) || !Number.isFinite(fine)) return { value: null, error: null, diagnostic: 'Non-finite integrand or integral' };
    const error = Math.abs(fine - coarse) / 15;
    return { value: sign * (fine + (fine - coarse) / 15), error, diagnostic: error > 1e-6 * (1 + Math.abs(fine)) ? 'Integral is numerically uncertain' : null };
  }
  function between(other, from = a, to = b) {
    // Validate separately so an operand cannot close the surrounding expression.
    api.expr(other, ['x'], []);
    const delta = '(' + source + ')-(' + other + ')';
    const difference = calculus(delta, [a, b], { samples });
    const l = Math.min(from, to), r = Math.max(from, to);
    const signed = difference.integral(from, to);
    const magnitude = calculus('abs(' + delta + ')', [a, b], { samples }).integral(l, r);
    const diagnostics = [...new Set([signed.diagnostic, magnitude.diagnostic].filter(Boolean))];
    const status = signed.value === null || magnitude.value === null ? 'undefined'
      : diagnostics.length ? 'unresolved' : l === r ? 'exact' : 'approximate';
    return { status, signed: signed.value, area: magnitude.value,
      gaps: difference.gaps.filter(g => g.x >= l && g.x <= r),
      error: { signed: signed.error, area: magnitude.error }, diagnostics };
  }
  return { domain: [a, b], gaps, between, evaluate(x) { if (!Number.isFinite(x) || x < a || x > b) throw new RangeError('point must lie in the domain'); const y = f(x); return Number.isFinite(y) ? y : null; }, derivative, tangent, roots, extrema, integral };
}
module.exports = calculus;
