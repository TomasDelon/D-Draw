module.exports = function locusLab(source, api) {
  const { ink, muted, blue, gold, teal, line, path, dot, circle, label, expr, args } = api;
  const match = /^(locus|envelope)\((.*)\)$/s.exec(source.trim());
  if (!match) throw TypeError('Expected locus(...) or envelope(...)');
  const [, kind, body] = match;
  const fields = body.trim() ? args(body) : [];
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const mix = (a, b, q) => (1 - q) * a + q * b;
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const fmt = value => String(+value.toFixed(3));
  function number(index, fallback, name, min, max) {
    const value = fields[index] === undefined ? fallback : expr(fields[index], [])();
    if (!Number.isFinite(value) || value < min || value > max) {
      throw RangeError(name + ' must be between ' + min + ' and ' + max);
    }
    return value;
  }
  const phaseAt = (t, state) => clamp(t + (state.offset || 0), 0, 1);

  if (kind === 'locus') {
    if (fields[0] === 'cycloid') fields.shift();
    if (fields.length > 2) throw TypeError('Expected locus(cycloid,radius,turns)');
    const radius = number(0, 1, 'Radius', .01, 100);
    const turns = number(1, 2, 'Turns', 1, 8);
    if (!Number.isInteger(turns)) throw RangeError('Turns must be an integer');
    const tau = 2 * Math.PI;
    const circumference = tau * radius;
    const scale = 576 / (turns * circumference + 2 * radius);
    const screen = ([x, y]) => [72 + scale * (x + radius), 249 - scale * y];
    const point = angle => [radius * (angle - Math.sin(angle)), 2 * radius * Math.sin(angle / 2) ** 2];
    const cusps = Array.from({ length: turns + 1 }, (_, i) => [i * circumference, 0]);
    // Cosine spacing concentrates vertices on both sides of each exact cusp.
    const angles = Array.from({ length: turns * 32 }, (_, i) =>
      tau * (Math.floor(i / 32) + (1 - Math.cos(Math.PI * (i % 32) / 32)) / 2));
    angles.push(turns * tau);
    const trace = angles.map(angle => screen(point(angle)));
    const ground = line(46, 249, 674, 249, muted, 1) + path(trace, muted, 1, 'none', '3 4')
      + cusps.map(cusp => dot(...screen(cusp), blue, 3)).join('');
    function frame(t, state = {}) {
      const phase = phaseAt(t, state);
      const angle = turns * tau * phase;
      const travel = radius * angle;
      const center = [travel, radius], contact = [travel, 0], tracer = point(angle);
      const xy = screen(tracer);
      const next = angles.findIndex(value => value >= angle);
      const rolled = next < 0 ? trace : trace.slice(0, next);
      const svg = ground + path([...rolled, xy], blue, 2)
        + circle(...screen(center), radius * scale, teal, 1.5)
        + line(...screen(center), ...xy, teal, 1.4) + dot(...screen(center), teal, 3)
        + dot(...screen(contact), ink, 3) + dot(...xy, gold, 5)
        + label(360, 28, 'Cycloid · locus of a rim point', ink)
        + label(360, 326, 'Roll distance ' + fmt(travel) + ' · circumference ' + fmt(circumference), muted);
      return { svg, observations: { kind: 'point-locus', phase, angle, radius, turns, center, contact,
        tracer, travel, circumference, cuspSpacing: circumference, cusps, samples: trace.length, loopCloses: false } };
    }
    function drag(x, y, state = {}, t = 0, start) {
      const initial = phaseAt(start?.t ?? t, start?.state ?? state);
      const center = screen([initial * turns * circumference, radius]);
      if (start && distance(center, [start.x, start.y]) > radius * scale + 12) return state;
      const delta = x - (start?.x ?? center[0]);
      return { offset: clamp(initial + delta / (turns * circumference * scale), 0, 1) - t };
    }
    return { frame, drag, poster: .625 };
  }

  if (fields.length && (fields.length < 3 || fields.length > 6)) {
    throw TypeError('Expected envelope(a(t),b(t),c(t),min,max,extent)');
  }
  const poles = [];
  const coefficients = (fields.length ? fields.slice(0, 3) : ['-2*t', '1', 't^2'])
    .map(expression => expr(expression, ['t'], poles));
  const min = number(3, -2, 'Minimum parameter', -100, 100);
  const max = number(4, 2, 'Maximum parameter', -100, 100);
  const extent = number(5, 5, 'Viewport half-width', .05, 100);
  const span = max - min;
  if (span < .0001) throw RangeError('Envelope parameter interval must have width at least .0001');
  const h = span / 65536;
  const screen = ([x, y]) => [360 + 111 * x / extent, 153 - 111 * y / extent];
  function signature(t) {
    return poles.map(pole => {
      const value = pole(t);
      return Number.isFinite(value) && value !== 0 ? Math.sign(value) : 0;
    });
  }
  const sameBranch = (a, b) => a.every((value, i) => value !== 0 && value === b[i]);
  function member(t) {
    const raw = coefficients.map(coefficient => coefficient(t));
    const norm = Math.hypot(raw[0], raw[1]);
    if (!norm || !Number.isFinite(norm)) return null;
    const normalized = raw.map(value => value / norm);
    return normalized.every(Number.isFinite) ? normalized : null;
  }
  function derivative(t, step, current, tag) {
    // Stay inside the authored interval, using a second-order one-sided
    // stencil at its ends. Normalize first to remove arbitrary line scaling.
    const direction = t - step < min ? 1 : t + step > max ? -1 : 0;
    const left = direction ? t + direction * step : t - step;
    const right = direction ? t + 2 * direction * step : t + step;
    if (!sameBranch(tag, signature(left)) || !sameBranch(tag, signature(right))) return null;
    const a = member(left), b = member(right);
    if (!a || !b || [a, b].some(v => current[0] * v[0] + current[1] * v[1] < .95)) return null;
    return current.map((v, i) => direction
      ? (-3 * v + 4 * a[i] - b[i]) / (2 * direction * step)
      : (b[i] - a[i]) / (2 * step));
  }
  const determinant = ([a, b], [da, db]) => a * db - b * da;
  function intersection([a, b, c], [da, db, dc], det) {
    if (!Number.isFinite(det) || Math.abs(det) < 1e-8 / span) return null;
    const point = [(b * dc - c * db) / det, (c * da - a * dc) / det];
    return point.every(Number.isFinite) ? point : null;
  }
  function evaluate(t) {
    const tag = signature(t);
    const active = member(t);
    const coarse = active && derivative(t, h, active, tag);
    const fine = active && derivative(t, h / 2, active, tag);
    const det = fine && determinant(active, fine);
    const p = coarse && intersection(active, coarse, determinant(active, coarse));
    const q = fine && intersection(active, fine, det);
    const difference = p && q ? distance(p, q) : null;
    const stepDifference = Number.isFinite(difference) ? difference : null;
    let contact = null;
    if (stepDifference !== null && stepDifference <= extent * .001) {
      const refined = fine.map((value, i) => (4 * value - coarse[i]) / 3);
      contact = intersection(active, refined, determinant(active, refined));
    }
    const visible = contact && contact.every(value => Math.abs(value) <= extent);
    return { t, tag: [...tag, Math.sign(det)], active, contact, stepDifference, xy: visible ? screen(contact) : null };
  }
  const segments = [];
  let samples = 0;
  let previous;
  function collect(left, right, depth) {
    const mid = evaluate((left.t + right.t) / 2);
    samples++;
    const continuous = left.xy && mid.xy && right.xy
      && sameBranch(left.tag, mid.tag) && sameBranch(mid.tag, right.tag);
    if (continuous) {
      const bend = distance(mid.xy, left.xy.map((value, i) => (value + right.xy[i]) / 2));
      if (bend <= .35 && distance(left.xy, right.xy) <= 24) {
        if (previous !== left) segments.push([left.xy]);
        segments.at(-1).push(right.xy);
        previous = right;
        return;
      }
    }
    if (depth === 4 || !(left.xy || mid.xy || right.xy)) return;
    collect(left, mid, depth + 1);
    collect(mid, right, depth + 1);
  }
  let left = evaluate(min);
  samples++;
  let family = '';
  function drawLine(active, color, width) {
    if (!active) return '';
    const [a, b, c] = active;
    const candidates = [];
    for (const edge of [-extent, extent]) {
      if (b) candidates.push([edge, (-c - a * edge) / b]);
      if (a) candidates.push([(-c - b * edge) / a, edge]);
    }
    const ends = candidates.filter(p => p.every(value => Math.abs(value) <= extent * (1 + 1e-12)));
    if (ends.length < 2) return '';
    const first = ends[0];
    const last = ends.find(p => distance(first, p) > extent * 1e-10);
    return last ? line(...screen(first), ...screen(last), color, width) : '';
  }
  for (let i = 1; i <= 48; i++) {
    const right = evaluate(mix(min, max, i / 48));
    samples++;
    collect(left, right, 0);
    left = right;
  }
  for (let i = 0; i <= 16; i++) family += drawLine(member(mix(min, max, i / 16)), muted, .55);
  const axes = line(...screen([-extent, 0]), ...screen([extent, 0]), muted, .7, '4 5')
    + line(...screen([0, -extent]), ...screen([0, extent]), muted, .7, '4 5');
  const trace = segments.map(segment => path(segment, blue, 2)).join('');
  function frame(t, state = {}) {
    const phase = phaseAt(t, state);
    const parameter = mix(min, max, phase);
    const { active, contact, stepDifference, xy } = evaluate(parameter);
    const svg = axes + family + trace + drawLine(active, teal, 1.8)
      + (xy ? dot(...xy, gold, 4.5) : '')
      + label(360, 20, 'Envelope of a family of lines', ink)
      + label(360, 326, 't = ' + fmt(parameter), muted);
    return { svg, observations: { kind: 'line-envelope', phase, parameter, line: active, contact, stepDifference,
      branches: segments.length, samples, loopCloses: false } };
  }
  function drag(x, y, state = {}, t = 0, start) {
    if (Math.abs((start?.x ?? x) - 360) > 111 || Math.abs((start?.y ?? y) - 153) > 111) return state;
    const initial = phaseAt(start?.t ?? t, start?.state ?? state);
    const phase = start ? initial + (x - start.x) / 222 : (x - 249) / 222;
    return { offset: clamp(phase, 0, 1) - t };
  }
  return { frame, drag, poster: .7 };
};
