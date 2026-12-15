module.exports = function physics(source, api) {
  const { ink, muted, blue, gold, teal, purple, red, line, path, dot, arrow, circle, label, expr, args } = api;
  const match = /^(flow|pendulum|optics|waves)\((.*)\)$/s.exec(source.trim());
  if (!match) throw Error('Expected flow(...), pendulum(...), optics(...) or waves(...)');
  const [, kind, body] = match;
  const fields = args(body);
  const tau = 2 * Math.PI;
  const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const add = (a, b, k) => [a[0] + k * b[0], a[1] + k * b[1]];
  const phaseSince = (t, start) => start === undefined ? t : (t - start + 1) % 1;
  const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const finite = p => p.every(Number.isFinite);
  const fmt = (n, digits = 3) => Number(n.toFixed(digits)).toString();
  function numeric(value, name, lo, hi) {
    const n = expr(value, [])();
    if (!Number.isFinite(n) || n < lo || n > hi) throw Error(name + ' must be between ' + lo + ' and ' + hi);
    return n;
  }
  function number(i, fallback, name, lo, hi) {
    return numeric(fields[i] || String(fallback), name, lo, hi);
  }
  function count(max) {
    if (fields.length > max) throw Error('Too many arguments for ' + kind);
  }
  function stride(points, max = 140) {
    const step = Math.max(1, Math.ceil((points.length - 1) / max));
    return points.filter((_, i) => i % step === 0 || i === points.length - 1);
  }
  function plot(cx, cy, sx, sy = sx) {
    return ([x, y]) => [cx + sx * x, cy - sy * y];
  }
  function rk4(field, p, h, check) {
    const slope = q => {
      const reason = check?.(p, q);
      if (reason) throw Error(reason);
      const v = field(...q);
      if (!finite(v)) throw Error('singularity');
      return v;
    };
    const a = slope(p);
    const b = slope(add(p, a, h / 2));
    const c = slope(add(p, b, h / 2));
    const d = slope(add(p, c, h));
    const next = p.map((v, i) => v + h * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) / 6);
    if (!finite(next)) throw Error('singularity');
    slope(next);
    return next;
  }
  function integrate(field, seed, duration, steps, check) {
    const h = duration / steps;
    const points = [seed];
    let stop = 'duration';
    for (let i = 0; i < steps; i++) {
      try { points.push(rk4(field, points[i], h, check)); }
      catch (error) {
        stop = error.message;
        break;
      }
    }
    function at(phase) {
      const index = clamp(phase * steps, 0, points.length - 1);
      const left = Math.floor(index);
      if (index !== left) {
        try { return rk4(field, points[left], (index - left) * h, check); }
        catch { return points[left]; }
      }
      return points[left];
    }
    return { points, stop, at, steps, h };
  }
  function estimate(coarse, fine) {
    let max = 0;
    for (let i = 0; i < coarse.points.length && i * 2 < fine.points.length; i++) {
      max = Math.max(max, distance(coarse.points[i], fine.points[i * 2]));
    }
    return max;
  }
  function cached(build) {
    let key, value;
    return (...input) => {
      const next = input.join('|');
      if (next !== key) {
        value = build(...input);
        key = next;
      }
      return value;
    };
  }
  if (kind === 'flow') {
    count(7);
    if (!fields[0] || !fields[1]) throw Error('flow needs two field expressions in x and y');
    const poles = [];
    const fx = expr(fields[0], ['x', 'y'], poles);
    const fy = expr(fields[1], ['x', 'y'], poles);
    const field = (x, y) => {
      try { return [fx(x, y), fy(x, y)]; } catch { return [NaN, NaN]; }
    };
    const extent = number(4, 2, 'Domain half-width', .05, 100);
    const seed = [number(2, 1, 'Initial x', -extent, extent), number(3, 0, 'Initial y', -extent, extent)];
    const duration = number(5, tau, 'Integration duration', .01, 60);
    const step = number(6, .05, 'Integration step', .001, 1);
    const steps = Math.min(2048, Math.ceil(duration / step));
    const scale = 132 / extent;
    const screen = plot(360, 180, scale);
    function check(from, to) {
      if (!finite(to)) return 'singularity';
      if (to.some(v => Math.abs(v) > extent)) return 'domain exit';
      for (const pole of poles) {
        const zero = api.zeroBetween(t => pole(...from.map((v, i) => mix(v, to[i], t))), 0, 1);
        if (zero !== null) return 'singularity';
      }
    }
    const oscillator = fields[0].trim() === 'y' && fields[1].replace(/\s/g, '') === '-x';
    const portrait = cached((x, y) => {
      const both = d => {
        const coarse = integrate(field, [x, y], d, steps, check);
        const fine = integrate(field, [x, y], d, steps * 2, check);
        return { ...fine, error: estimate(coarse, fine) };
      };
      return { forward: both(duration), backward: both(-duration) };
    });
    let staticSvg = arrow(210, 180, 510, 180, muted, .8)
      + arrow(360, 330, 360, 30, muted, .8);
    for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) {
      const p = [i * extent / 4, j * extent / 4];
      const v = field(...p);
      if (!finite(v)) continue;
      const magnitude = Math.hypot(...v);
      const xy = screen(p);
      if (magnitude < 1e-12) staticSvg += circle(...xy, 3.5, purple, 1.3);
      else {
        const [dx, dy] = [v[0] / magnitude, -v[1] / magnitude].map(q => q * 8);
        staticSvg += arrow(xy[0] - dx, xy[1] - dy, xy[0] + dx, xy[1] + dy, muted, .75);
      }
    }
    function position(t, state, traces) {
      const elapsed = phaseSince(t, state.startPhase);
      const signed = elapsed + (state.offset || 0);
      return signed < 0 ? traces.backward.at(-signed) : traces.forward.at(signed);
    }
    function frame(t, state = {}) {
      const initial = state.seed || seed;
      const traces = portrait(...initial);
      const { forward, backward } = traces;
      const p = position(t, state, traces);
      const [vx, vy] = field(...p);
      const xy = screen(p);
      const error = Math.max(forward.error, backward.error);
      let svg = staticSvg + path(stride(backward.points).map(screen), teal, 1.7, 'none', '5 4')
        + path(stride(forward.points).map(screen), blue, 2) + circle(...screen(initial), 6, blue, 1.5)
        + dot(...xy, gold, 4.5);
      const speed = Math.hypot(vx, vy);
      if (Number.isFinite(speed) && speed > 1e-12) {
        svg += arrow(...xy, xy[0] + 25 * vx / speed, xy[1] - 25 * vy / speed, gold, 2);
      }
      svg += label(360, 25, 'Planar vector field', ink) + label(504, 187, 'x', muted)
        + label(371, 52, 'y', muted) + label(110, 142, 'Forward', blue) + label(110, 168, 'Backward', teal)
        + label(110, 198, 'Equilibrium', purple)
        + label(610, 142, 'Step difference', muted) + label(610, 168, error.toExponential(2), ink)
        + label(610, 198, 'Domain ±' + fmt(extent), muted)
        + label(360, 340, forward.stop === 'duration' && backward.stop === 'duration'
          ? 'Drag the tracer or seed a new orbit' : 'Forward: ' + forward.stop + '  ·  Backward: ' + backward.stop, muted);
      const observations = { x: p[0], y: p[1], vx: Number.isFinite(vx) ? vx : null,
        vy: Number.isFinite(vy) ? vy : null, step: Math.abs(forward.h), stepDifference: error,
        forwardEnd: forward.points.at(-1), backwardEnd: backward.points.at(-1),
        forwardStop: forward.stop, backwardStop: backward.stop, steps: forward.steps };
      if (oscillator) observations.oscillatorEnergy = (p[0] ** 2 + p[1] ** 2) / 2;
      return { svg, observations };
    }
    function drag(x, y, state = {}, t = 0, start) {
      const initial = start?.state || state;
      const traces = portrait(...(initial.seed || seed));
      if (start && distance([start.x, start.y], screen(position(start.t, initial, traces))) < 14) {
        let best = Infinity, phase = 0;
        for (const [direction, trace] of [[1, traces.forward], [-1, traces.backward]]) {
          trace.points.forEach((p, i) => {
            const error = distance(screen(p), [x, y]);
            if (error < best) {
              best = error;
              phase = direction * i / trace.steps;
            }
          });
        }
        return { ...initial, startPhase: t, offset: phase };
      }
      return { startPhase: t, seed: [clamp((x - 360) / scale, -extent, extent), clamp((180 - y) / scale, -extent, extent)] };
    }
    return { frame, drag };
  }
  if (kind === 'pendulum') {
    count(7);
    const degrees = Math.PI / 180;
    const initialAngle = number(0, 60, 'Initial angle (degrees)', -175, 175) * degrees;
    const length = number(1, 1, 'Length (m)', .05, 100);
    const damping = number(2, 0, 'Damping (1/s)', 0, 10);
    const periods = number(3, 4, 'Nominal periods', 1, 8);
    const step = number(4, .04, 'Integration step (s)', .001, .5);
    const gravity = number(5, 9.81, 'Gravity (m/s²)', .05, 50);
    const showEnergy = number(6, 0, 'Energy display', 0, 1) !== 0;
    const natural = Math.sqrt(gravity / length);
    const smallAnglePeriod = tau / natural;
    const duration = periods * smallAnglePeriod;
    const steps = Math.ceil(Math.max(duration / step, duration * damping, periods * 32));
    if (steps > 2048) throw Error('Pendulum exceeds 2048 coarse steps. Reduce periods or increase the requested step.');
    const field = (angle, velocity) => [velocity, -(gravity / length) * Math.sin(angle) - damping * velocity];
    const energyAt = ([angle, velocity]) => (length * velocity) ** 2 / 2 + gravity * length * (1 - Math.cos(angle));
    const simulation = cached(angle => {
      const coarse = integrate(field, [angle, 0], duration, steps);
      const fine = integrate(field, [angle, 0], duration, 2 * steps);
      const initialEnergy = energyAt([angle, 0]);
      const crossings = [];
      let largestGain = 0;
      const drift = trajectory => trajectory.points.reduce((max, p) =>
        Math.max(max, Math.abs(energyAt(p) - initialEnergy)), 0);
      for (let i = 1; i < fine.points.length; i++) {
        const a = fine.points[i - 1], b = fine.points[i];
        largestGain = Math.max(largestGain, energyAt(b) - energyAt(a));
        if (a[0] > 0 && b[0] <= 0) crossings.push((i - 1 + a[0] / (a[0] - b[0])) * fine.h);
      }
      return { fine, initialEnergy, largestGain, period: crossings.length >= 2 ? crossings[1] - crossings[0] : null,
        energyDrift: drift(fine), coarseEnergyDrift: drift(coarse), stepDifference: estimate(coarse, fine) };
    });
    function frame(t, state = {}) {
      const initial = state.angle ?? initialAngle;
      const { fine, initialEnergy, largestGain, period, energyDrift, coarseEnergyDrift, stepDifference } = simulation(initial);
      const phase = phaseSince(t, state.startPhase);
      const p = fine.at(phase);
      const [angle, velocity] = p;
      const energy = energyAt(p);
      const kinetic = (length * velocity) ** 2 / 2;
      const potential = energy - kinetic;
      const pivot = [145, 145];
      const rod = clamp(90 + Math.log2(length) * 13, 63, 117);
      const bob = [pivot[0] + rod * Math.sin(angle), pivot[1] + rod * Math.cos(angle)];
      const center = showEnergy ? 380 : 510;
      const phasePlot = plot(center, 180, 95 / Math.max(.02, Math.abs(initial)), 92 / Math.max(.02, Math.abs(initial) * natural));
      let svg = label(145, 35, 'Pendulum', ink) + label(center, 35, 'Phase portrait', ink)
        + circle(...pivot, rod, muted, .55)
        + line(...pivot, pivot[0], pivot[1] + rod, muted, 1, '4 5')
        + line(...pivot, ...bob, blue, 2.5) + dot(...pivot, ink, 3) + dot(...bob, gold, 8)
        + label(145, 280, 'θ = ' + fmt(angle / degrees, 1) + '°', blue)
        + arrow(center - 109, 180, center + 109, 180, muted, .75)
        + arrow(center, 283, center, 72, muted, .75)
        + label(center + 110, 224, 'θ (rad)', muted)
        + label(center + 48, 76, 'ω (rad/s)', muted)
        + path(stride(fine.points, 200).map(phasePlot), blue, 1.65) + dot(...phasePlot(p), gold, 5)
        + label(center, 293, 't = ' + fmt(phase * duration, 2) + ' s', gold);
      if (showEnergy) {
        const baseline = 243, height = 118 / (initialEnergy || 1);
        const bar = api.legacy ? line : (x,y,u,v,c,w) => y===v ? '' : line(x,y,u,v,c,w).replace('/>', ' stroke-linecap="butt"/>');
        svg += label(598, 35, 'Specific energy', ink) + label(598, 65, 'J per kg', muted)
          + line(537, baseline, 664, baseline, muted, .75)
          + bar(566, baseline, 566, baseline - kinetic * height, teal, 17)
          + bar(631, baseline, 631, baseline - potential * height, purple, 17)
          + label(566, 264, 'Kinetic', teal) + label(631, 264, 'Potential', purple)
          + label(598, 293, 'Total ' + fmt(energy, 4), ink);
      }
      svg += label(360, 330, 'L = ' + fmt(length) + ' m  ·  g = ' + fmt(gravity)
        + ' m/s²  ·  damping = ' + fmt(damping) + ' per s', muted);
      // BEGIN local symbols
      if (api.annotations === 'symbols') {
        svg += label(center + 121, 186, 'θ', ink) + label(center + 14, 63, 'ω', ink)
          + label(bob[0]+22*Math.sin(angle), bob[1]+22*Math.cos(angle), 'm', gold)
          + label(pivot[0]-14, pivot[1]-12, 'O', ink);
        if (showEnergy) svg += label(566, 263, 'K', teal) + label(631, 263, 'U', purple);
      }
      // END local symbols
      return { svg, observations: { time: phase * duration, angle, velocity, energy, kinetic, potential,
        loopCloses: false,
        length, gravity, damping, period, smallAnglePeriod, initialEnergy, largestGain, energyDrift,
        coarseEnergyDrift, stepDifference, step: fine.h } };
    }
    function drag(x, y, state = {}, t = 0) {
      if (x > 267 || x === 145 && y === 145) return state;
      return { startPhase: t, angle: clamp(Math.atan2(x - 145, y - 145), -175 * degrees, 175 * degrees) };
    }
    return { frame, drag };
  }
  if (kind === 'optics') {
    count(6);
    if (fields[5] && fields[5] !== 'mirror') throw Error('Optics mode must be mirror');
    const mirror = fields[5] === 'mirror';
    const degrees = Math.PI / 180;
    const n1 = number(0, 1.5, 'Incident refractive index', .05, 20);
    const n2 = number(1, 1, 'Transmitted refractive index', .05, 20);
    const initial = number(2, 25, 'Initial angle (degrees)', -65, 65) * degrees;
    const peak = number(3, 60, 'Sweep angle (degrees)', -65, 65) * degrees;
    const arcs = number(4, 1, 'Angle arcs', 0, 1) !== 0;
    const criticalAngle = !mirror && n1 > n2 ? Math.asin(n2 / n1) : null;
    const smooth = q => q * q * (3 - 2 * q);
    const height = 110, level = 180, emitterX = 360;
    function incident(t, state) {
      const first = state.angle ?? initial;
      const phase = phaseSince(t, state.startPhase);
      let progress = 2 * Math.min(phase, 1 - phase);
      const stops = criticalAngle === null ? [] : [-criticalAngle, criticalAngle].filter(angle =>
        (first - angle) * (peak - angle) < 0);
      if (first > peak) stops.reverse();
      if (!stops.length) return mix(first, peak, smooth(progress));
      const travel = (1 - .18 * stops.length) / Math.abs(peak - first);
      let from = first;
      for (const to of stops) {
        const duration = Math.abs(to - from) * travel;
        if (progress < duration) return mix(from, to, smooth(progress / duration));
        if (progress <= duration + .18) return to;
        progress -= duration + .18;
        from = to;
      }
      return mix(from, peak, smooth(clamp(progress / (Math.abs(peak - from) * travel), 0, 1)));
    }
    function geometry(t, state) {
      const angle = incident(t, state);
      const sine = n1 / n2 * Math.sin(angle);
      const transmitted = mirror || Math.abs(sine) > 1 + 1e-13 ? null : Math.asin(clamp(sine, -1, 1));
      return { angle, transmitted, x: emitterX + height * Math.tan(angle) };
    }
    function frame(t, state = {}) {
      const { angle, transmitted, x } = geometry(t, state);
      const impact = [x, level];
      function ray(a, vertical, color) {
        const dx = Math.sin(a), dy = vertical * Math.cos(a);
        const horizontalLimit = dx > 0 ? (692 - x) / dx : dx < 0 ? (28 - x) / dx : Infinity;
        const length = Math.min(163, horizontalLimit, 117 / Math.abs(dy));
        return arrow(...impact, x + length * dx, level + length * dy, color, 2.4);
      }
      function arc(radius, a, direction, color) {
        if (Math.abs(a) < .001) return '';
        const points = Array.from({ length: 17 }, (_, i) => {
          const partial = a * i / 16;
          return [x + radius * Math.sin(partial), level + direction * radius * Math.cos(partial)];
        });
        return path(points, color, 1.2);
      }
      let svg = label(95, 36, 'Medium 1  ·  n = ' + fmt(n1), ink)
        + (mirror ? label(95, 322, 'Mirror', ink) : label(95, 322, 'Medium 2  ·  n = ' + fmt(n2), ink))
        + line(27, level, 693, level, muted, 1)
        + line(x, 58, x, 300, muted, 1, '4 5') + label(x, 47, 'Normal', muted)
        + arrow(emitterX, level - height, ...impact, blue, 2.4)
        + ray(angle, -1, purple) + dot(emitterX, level - height, blue, 4)
        + dot(...impact, gold, 4.5);
      if (transmitted !== null) svg += ray(transmitted, 1, teal);
      if (arcs) {
        svg += arc(36, -angle, -1, blue) + arc(42, angle, -1, purple);
        if (transmitted !== null) svg += arc(40, transmitted, 1, teal);
      }
      svg += label(132, 112, 'Incidence ' + fmt(Math.abs(angle / degrees), 1) + '°', blue)
        + label(598, 26, 'Reflection ' + fmt(Math.abs(angle / degrees), 1) + '°', purple)
        + (mirror ? '' : label(579, 322, transmitted === null ? 'Total internal reflection'
          : 'Transmission ' + fmt(Math.abs(transmitted / degrees), 1) + '°', transmitted === null ? red : teal));
      if (criticalAngle !== null) svg += label(360, 340, 'Critical angle ' + fmt(criticalAngle / degrees, 2) + '°', muted);
      // BEGIN local symbols
      if (api.annotations === 'symbols') {
        svg += label(x + 16, level - 130, 'N', ink);
        if (!mirror) svg += label(212, level - 25, 'n_1', ink) + label(212, level + 25, 'n_2', ink);
        // Keep symbols inside their sectors. Suppress collapsed angles.
        function sector(a, side, name, color) {
          if (!arcs || Math.abs(a) < .24) return '';
          const r = Math.max(77, 12/Math.sin(Math.abs(a)/2));
          return label(x + r*Math.sin(a/2), level + side*r*Math.cos(a/2), name, color);
        }
        svg += sector(-angle,-1,'i',blue) + sector(angle,-1,'r',purple);
        if (transmitted !== null) svg += sector(transmitted,1,'t',teal);
      }
      // END local symbols
      return { svg, observations: { thetaIncident: angle, thetaReflected: angle,
        thetaTransmitted: transmitted, criticalAngle, impactX: x, n1, n2 } };
    }
    function drag(x, y, state = {}, t = 0, start) {
      const before = start?.state || state;
      if (start) {
        const hit = geometry(start.t, before).x;
        const q = clamp((start.y - (level - height)) / height, 0, 1);
        const beamX = mix(emitterX, hit, q);
        if (distance([start.x, start.y], [beamX, mix(level - height, level, q)]) > 16) return state;
      }
      const hit = geometry(start?.t ?? t, before).x;
      const target = start ? hit + x - start.x : x;
      return { startPhase: t, angle: clamp(Math.atan((target - emitterX) / height), -65 * degrees, 65 * degrees) };
    }
    return { frame, drag };
  }
  if (kind === 'waves') {
    const family = /^odd\(([1-7])\)$/.exec(fields[2]);
    if(family && fields.length===3){
      const orders=Array.from({length:+family[1]},(_,i)=>2*i+1);
      fields.splice(2,1,...orders.map(k=>'term(1/'+k+','+k+',0)'));
    }
    const duration = number(0, 1, 'Trace duration (s)', .05, 60);
    const staged = number(1, 0, 'Staged reveal', 0, 1) !== 0;
    const terms = fields.slice(2).map(text => {
      const term = /^term\((.*)\)$/s.exec(text);
      if (!term) throw Error('Expected term(amplitude, frequency, phase)');
      const parameters = args(term[1]);
      if (parameters.length !== 3) throw Error('A term needs amplitude, frequency in Hz and phase in degrees');
      return {
        amplitude: numeric(parameters[0], 'Amplitude', -100, 100),
        frequency: numeric(parameters[1], 'Frequency (Hz)', 0, 200),
        phase: numeric(parameters[2], 'Phase (degrees)', -3600, 3600) * Math.PI / 180
      };
    });
    if (terms.length < 1 || terms.length > 7) throw Error('waves needs one to seven terms');
    const colors = [blue, teal, purple, red, ink, muted, gold];
    const magnitudes = terms.map(term => Math.abs(term.amplitude));
    const total = magnitudes.reduce((sum, magnitude) => sum + magnitude, 0);
    const maximum = Math.max(...magnitudes) || 1;
    const active = terms.filter(term => term.amplitude !== 0);
    const cycles = Math.max(0, ...active.map(term => term.frequency * duration));
    const samples = Math.max(72, Math.ceil(cycles * 12));
    const resolved = samples <= 384;
    const playbackResolved = cycles <= 12;
    const loopCloses = active.every(({ frequency }) => Math.abs(frequency * duration - Math.round(frequency * duration)) < 1e-9);
    const beatFrequency = active.length === 2 ? Math.abs(active[0].frequency - active[1].frequency) : null;
    const size = 96 / (total || 1);
    const vectorPlot = plot(143, 169, size);
    const wavePlot = plot(303, 169, 365, size);
    const ease = q => {
      const x = clamp(q, 0, 1);
      return x * x * (3 - 2 * x);
    };
    function gainsAt(t) {
      return terms.map((_, i) => {
        if (!staged || !i) return 1;
        const begin = .22 + (i - 1) * .46 / (terms.length - 1);
        return ease((t - begin) / .12) * ease((1 - t) / .12);
      });
    }
    const waveform = cached((...gains) => {
      if (!resolved) return '';
      return path(Array.from({ length: samples + 1 }, (_, i) => {
        const q = i / samples;
        const value = terms.reduce((sum, term, j) => sum + gains[j] * term.amplitude
          * Math.sin(tau * term.frequency * duration * q + term.phase), 0);
        return wavePlot([q, value]);
      }), gold, 1.9);
    });
    function warning(x, y, message) {
      return label(x, y, message, red) || '<text x="' + x + '" y="' + (y + 5)
        + '" text-anchor="middle" fill="' + red + '" font-family="serif" font-size="17">' + message + '</text>';
    }
    function frame(t, state = {}) {
      const phase = ((t + (state.offset || 0)) % 1 + 1) % 1;
      const q = t === 1 && !state.offset ? 1 : phase;
      const gains = gainsAt(q);
      const time = duration * q;
      const cursor = 303 + 365 * q;
      const spectrumVisible = !staged || q >= .74 && q <= .88;
      const value = terms.reduce((sum, term, i) => sum + gains[i] * term.amplitude
        * Math.sin(tau * term.frequency * time + term.phase), 0);
      let svg = line(47, 169, 239, 169, muted, .7, '4 5') + line(143, 73, 143, 265, muted, .7, '4 5')
        + arrow(295, 169, 681, 169, muted, .7)
        + label(143, 34, 'Rotating vectors', ink) + label(486, 34, 'Linked waveform', ink);
      let endpoint = [0, 0];
      terms.forEach((term, i) => {
        const angle = tau * term.frequency * time + term.phase;
        const radius = gains[i] * term.amplitude;
        const next = add(endpoint, [Math.cos(angle), Math.sin(angle)], radius);
        if (radius) {
          const startXY = vectorPlot(endpoint), endXY = vectorPlot(next);
          svg += circle(...startXY, Math.abs(radius * size), muted, .5)
            + arrow(...startXY, ...endXY, colors[i], 2.4);
          if (resolved) {
            svg += line(cursor, startXY[1], cursor, endXY[1], colors[i], 2.1);
          }
        }
        endpoint = next;
      });
      const tip = vectorPlot(endpoint);
      svg += dot(...tip, gold, 4.5);
      if (resolved) {
        const [wx, wy] = wavePlot([q, value]);
        svg += line(tip[0], tip[1], wx, wy, gold, .9, '4 5') + waveform(...gains) + dot(wx, wy, gold, 4);
      } else {
        svg += warning(486, 150, 'Unresolved waveform')
          + label(486, 194, 'Shorten the time window or lower the frequency', muted);
      }
      svg += label(306, 278, '0', muted) + label(657, 278, fmt(duration) + ' s', muted);
      if (spectrumVisible) {
        svg += label(145, 319, 'Coefficient magnitudes', ink) + line(275, 326, 667, 326, muted, .7);
        terms.forEach((term, i) => {
          const x = 275 + 392 * (i + .5) / terms.length;
          const magnitude = magnitudes[i];
          if (magnitude) svg += line(x, 326, x, 326 - 32 * magnitude / maximum, colors[i], 10);
          svg += label(x, 343, fmt(term.frequency, 2) + (terms.length === 7 ? '' : ' Hz'), colors[i]);
        });
        if (terms.length === 7) svg += label(145, 343, 'Frequency (Hz)', muted);
      }
      if (!loopCloses || !playbackResolved) {
        svg += warning(140, 284, !loopCloses ? 'Open time interval' : 'Playback may undersample');
      }
      return { svg,
        handles: [{action:'phase',at:tip,hit:19,writes:['offset'],domain:[0,1],branch:'nearest'}],
      observations: { time, endpoint, value, magnitudes, gains, spectrumVisible,
        resolved, playbackResolved, samples: resolved ? samples + 1 : 0,
        samplesPerCycle: resolved && cycles ? samples / cycles : null, loopCloses, beatFrequency } };
    }
    function drag(x, y, state = {}, t = 0) {
      if (x < 270 || y > 282) return state;
      return { offset: clamp((x - 303) / 365, 0, 1 - 1e-12) - t };
    }
    return { frame, drag, poster: staged ? .8 : 0 };
  }
};
