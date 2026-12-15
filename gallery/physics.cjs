'use strict';

function renderPhysics(makeStudy) {
  function helpers() {
    const blue = '#82b7e5', teal = '#73c6af', gold = '#e4ae72', white = '#e3e9e7', grid = '#39444c';
    const num = (n) => typeof n === 'number' ? Number(n.toFixed(3)) : n;
    const attr = (obj) => Object.entries(obj).map(([name, value]) => ` ${name}="${num(value)}"`).join('');
    const shape = (tag, obj) => `<${tag}${attr(obj)}/>`;
    const line = (x1, y1, x2, y2, stroke = grid, weight = 1) => shape('line', { x1, y1, x2, y2, stroke, 'stroke-width': weight });
    const circle = (cx, cy, r, stroke = grid, fill = 'none') => shape('circle', { cx, cy, r, stroke, fill });
    const path = (d, stroke = grid, weight = 1) => shape('path', { d, stroke, 'stroke-width': weight });
    const poly = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${num(x)} ${num(y)}`).join('');
    const sample = (fn, start = 0, end = 1, count = 120) => poly(Array.from({ length: count + 1 }, (_, i) => fn(start + i * (end - start) / count)));
    const ticks = (start, end, step, fn) => Array.from({ length: Math.floor((end - start) / step) + 1 }, (_, i) => fn(start + step * i)).join('');
    // A fixed surface has one contact edge and short strokes on the material side.
    const support = (x, y, length, angle) => {
      const count = Math.floor(length / 7);
      const hatch = ticks(0, count - 1, 1, i => line(i*7+1, 0, i*7+6, -6, '#81909a', .9));
      return '<g transform="translate('+x+' '+y+') rotate('+angle+')">'+hatch+line(0,0,length,0,white,1.65)+'</g>';
    };
    const mount = (x, y) => support(x-21,y-9,42,0) + line(x,y-9,x,y,white,1.6) + circle(x,y,2.8,white,'#101010');
    const axes = (x, y, rx, ry) => line(x - rx, y, x + rx, y) + line(x, y - ry, x, y + ry)
      + ticks(x - rx, x + rx, 16, (u) => line(u, y - 2, u, y + 2)) + ticks(y - ry, y + ry, 16, (v) => line(x - 2, v, x + 2, v));
    const coil = (x, y, endX, endY, turns = 9, radius = 8) => {
      const length = Math.hypot(endX - x, endY - y);
      const ux = (endX - x) / length, uy = (endY - y) / length;
      const lead = Math.min(13, length * 0.18);
      // Project one helical turn as four tangent-continuous cubic arcs.
      const pitch=(length-2*lead)/turns, depth=Math.min(radius*.68,pitch*.38);
      const point=(s,r)=>num(x+s*ux-r*uy)+' '+num(y+s*uy+r*ux);
      const turnsXY=[[1,0],[0,1],[-1,0],[0,-1]];
      const k=4*(Math.sqrt(2)-1)/3;
      let d='M'+point(0,0)+'L'+point(lead,0);
      for(let i=0;i<4*turns;i++){
        const [c,s]=turnsXY[i%4], [u,v]=turnsXY[(i+1)%4];
        const start=lead+i*pitch/4, end=start+pitch/4;
        d+='C'+point(start+pitch/12+depth*(1-c+k*s),radius*(s+k*c))+' '
          +point(end-pitch/12+depth*(1-u-k*v),radius*(v-k*u))+' '
          +point(end+depth*(1-u),radius*v);
      }
      return d+'L'+point(length,0);
    };
    const plotY = (y, h, value) => y + h * (0.5 - value / 2.2);
    const plot = (x, y, w, h, curves) => line(x, y + h / 2, x + w, y + h / 2)
      + ticks(x, x + w, w / 6, (u) => shape('path', { d: `M${u} ${y}v${h}`, stroke: grid, 'stroke-dasharray': '2 5', 'stroke-width': 0.7 }))
      + curves.map(([f, stroke]) => path(sample((t) => [x + t * w, plotY(y, h, f(t))]), stroke, 1.15)).join('');
    const rk4 = (f, state, h) => {
      const offset = (slope, step) => state.map((v, i) => v + slope[i] * step);
      const a = f(state), b = f(offset(a, h / 2)), c = f(offset(b, h / 2)), d = f(offset(c, h));
      return state.map((v, i) => v + h * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) / 6);
    };
    return { blue, teal, gold, white, grid, num, shape, circle, path, line, poly, sample, ticks, mount, support, axes, coil, plot, plotY, rk4 };
  }

  function play(makeStudy, helpers) {
    const tools = helpers();
    const study = makeStudy(tools, () => '');
    const svg = document.documentElement;
    const button = svg.querySelector('#playback');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const nodes = new Map();
    const step = 1 / 240;
    let state = study.initial;
    let time = 0, remainder = 0, previous, frame;
    let playing = !motion.matches;
    function draw(now) {
      const elapsed = previous === undefined ? 0 : Math.min((now - previous) / 1000, 0.05);
      previous = now;
      time += elapsed;
      if (study.advance) {
        remainder += elapsed;
        while (remainder >= step) {
          state = study.advance(state, step);
          remainder -= step;
        }
      }
      for (const [id, values] of Object.entries(study.frame(time, state))) {
        if (!nodes.has(id)) nodes.set(id, svg.querySelector(`#${id}`));
        for (const [key, value] of Object.entries(values)) nodes.get(id).setAttribute(key, tools.num(value));
      }
      frame = requestAnimationFrame(draw);
    }
    function sync() {
      button.setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation');
      cancelAnimationFrame(frame);
      previous = undefined;
      if (playing && !document.hidden) frame = requestAnimationFrame(draw);
    }
    function toggle() {
      playing = !playing;
      sync();
    }
    button.addEventListener('click', toggle);
    button.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (!event.repeat) toggle();
      }
    });
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', () => {
      playing = !motion.matches;
      sync();
    });
    sync();
  }

  const tools = helpers();
  const moving = [];
  const study = makeStudy(tools, (id, tag, attr) => {
    moving.push([id, tag, attr]);
    return `<!--${id}-->`;
  });
  const first = study.frame(0, study.initial);
  const poster = moving.reduce((markup, [id, tag, attr]) =>
    markup.replace(`<!--${id}-->`, tools.shape(tag, { id, ...attr, ...first[id] })), study.drawing);
  const escape = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const runtime = `(${play.toString()})(${makeStudy.toString()}, ${helpers.toString()});`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300" style="background:#101010" role="group" aria-labelledby="study-title study-description" fill="none" stroke-linecap="round" stroke-linejoin="round">
<title id="study-title">${escape(study.title)}</title>
<desc id="study-description">${escape(study.description)} Click or press Enter or Space to pause or resume.</desc>
<rect width="480" height="300" fill="#101010"/>
${poster}
<rect id="playback" width="480" height="300" fill="transparent" tabindex="0" role="button" aria-label="Play animation" style="cursor:pointer"/>
<script><![CDATA[${runtime}]]></script>
</svg>`;
}

function doublePendulum({ blue, teal, gold, white, line, path, circle, mount, sample, poly, rk4 }, moving) {
  const l1 = 1.02, l2 = 0.84, m1 = 1.2, m2 = 0.9, g = 9.81;
  const initial = [1.73, 1.09, 0, 0.8];
  // Solve the two-by-two Euler–Lagrange mass matrix for angular acceleration.
  function derivative([a, b, va, vb]) {
    const delta = a - b;
    const A = (m1 + m2) * l1 ** 2, B = m2 * l1 * l2 * Math.cos(delta), C = m2 * l2 ** 2;
    const coupling = m2 * l1 * l2 * Math.sin(delta);
    const F = -(m1 + m2) * g * l1 * Math.sin(a) - coupling * vb ** 2;
    const G = -m2 * g * l2 * Math.sin(b) + coupling * va ** 2;
    const det = A * C - B * B;
    return [va, vb, (C * F - B * G) / det, (A * G - B * F) / det];
  }
  const advance = (s, dt) => rk4(derivative, s, dt);
  const x = 240, y = 110, scale = 72;
  function positions([a, b]) {
    const x1 = x + scale * l1 * Math.sin(a), y1 = y + scale * l1 * Math.cos(a);
    return [x1, y1, x1 + scale * l2 * Math.sin(b), y1 + scale * l2 * Math.cos(b)];
  }
  const trail = [];
  let previous = -1;
  let preview = initial;
  const posterTrail = Array.from({ length: 275 }, () => {
    const tip = positions(preview).slice(2);
    preview = advance(advance(advance(preview, -1 / 240), -1 / 240), -1 / 240);
    return tip;
  }).reverse();
  return {
    title: 'Double pendulum', description: 'Two freely hinged rods under gravity, with a trail from the outer mass.', initial, advance,
    drawing: moving('trail', 'path', { stroke: teal, 'stroke-width': 1.2, opacity: 0.4 })
      + moving('upper-rod', 'line', { x1: x, y1: y, stroke: white, 'stroke-width': 1.4 })
      + moving('lower-rod', 'line', { stroke: blue, 'stroke-width': 1.4 }) + mount(x, y)
      + moving('hinge', 'circle', { r: 6.4, fill: blue })
      + moving('outer-mass', 'circle', { r: 5.54, fill: gold }),
    frame(t, state) {
      const [x1, y1, x2, y2] = positions(state);
      if (t - previous >= 1 / 60) {
        trail.push([x2, y2]);
        if (trail.length > 150) trail.shift();
        previous = t;
      }
      const history = posterTrail.slice(posterTrail.length - (150 - trail.length)).concat(trail);
      return {
        trail: { d: poly(history) }, 'upper-rod': { x2: x1, y2: y1 }, 'lower-rod': { x1, y1, x2, y2 },
        hinge: { cx: x1, cy: y1 }, 'outer-mass': { cx: x2, cy: y2 },
      };
    },
  };
}

function springMass({ blue, teal, gold, white, grid, line, mount, coil, plot, plotY }, moving) {
  const k = 18, m = 1.4, omega = Math.sqrt(k / m), period = 2 * Math.PI / omega;
  const displacement = (t) => Math.cos(omega * t + 0.9);
  const x = 135, y = 165, amplitude = 49;
  const px = 238, py = 104, pw = 174, ph = 123;
  return {
    title: 'Vertical spring and mass', description: 'A mass oscillates around gravitational equilibrium. The trace plots displacement over two periods.',
    drawing: line(92, y, 180, y) + plot(px, py, pw, ph, [[(u) => displacement(u * period * 2), teal]])
      + moving('spring', 'path', { stroke: blue, 'stroke-width': 1.35 }) + mount(x, 49)
      + moving('mass', 'rect', { x: x - 13, width: 26, height: 23, rx: 3, fill: '#272420', stroke: gold, 'stroke-width': 1.4 })
      + moving('center', 'circle', { cx: x, r: 2, fill: gold })
      + moving('time', 'line', { y1: py, y2: py + ph, stroke: grid }) + moving('marker', 'circle', { r: 4, fill: white }),
    frame(t) {
      const d = displacement(t), center = y + amplitude * d, cursor = px + (t % (2 * period)) * pw / (2 * period);
      return {
        spring: { d: coil(x, 49, x, center - 11.5) }, mass: { y: center - 11.5 }, center: { cy: center },
        time: { x1: cursor, x2: cursor }, marker: { cx: cursor, cy: plotY(py, ph, d) },
      };
    },
  };
}

function harmonicOscillator({ blue, teal, gold, white, grid, circle, axes, plot, plotY }, moving) {
  const omega = 2.28, phase = 0.68, period = 2 * Math.PI / omega;
  const position = (t) => Math.cos(omega * t + phase), velocity = (t) => -Math.sin(omega * t + phase);
  const x = 127, y = 153, r = 72;
  const px = 240, py = 92, pw = 174, ph = 125;
  return {
    title: 'Harmonic oscillator', description: 'Position and scaled velocity on the phase circle and over time.',
    drawing: axes(x, y, 86, 86) + circle(x, y, r, blue)
      + plot(px, py, pw, ph, [[(u) => position(u * period * 2), teal], [(u) => velocity(u * period * 2), gold]])
      + moving('radius', 'line', { x1: x, y1: y, stroke: blue })
      + moving('components', 'path', { stroke: grid, 'stroke-dasharray': '3 4' })
      + moving('phase', 'circle', { r: 3.6, fill: white })
      + moving('position', 'circle', { cy: y, r: 2.65, fill: teal })
      + moving('velocity', 'circle', { cx: x, r: 2.65, fill: gold })
      + moving('time', 'line', { y1: py, y2: py + ph, stroke: grid })
      + moving('position-marker', 'circle', { r: 3.4, fill: teal })
      + moving('velocity-marker', 'circle', { r: 3.4, fill: gold }),
    frame(t) {
      const p = position(t), v = velocity(t), cx = x + r * p, cy = y - r * v;
      const cursor = px + (t % (2 * period)) * pw / (2 * period);
      return {
        radius: { x2: cx, y2: cy }, components: { d: `M${cx} ${y}V${cy}H${x}` }, phase: { cx, cy },
        position: { cx }, velocity: { cy }, time: { x1: cursor, x2: cursor },
        'position-marker': { cx: cursor, cy: plotY(py, ph, p) }, 'velocity-marker': { cx: cursor, cy: plotY(py, ph, v) },
      };
    },
  };
}

function coupledSprings({ support, blue, teal, gold, grid, line, coil, plot, plotY, ticks, sample }, moving) {
  const m = 1, outer = 5, coupling = 1.65;
  const symmetric = Math.sqrt(outer / m), antisymmetric = Math.sqrt((outer + 2 * coupling) / m);
  const a = 34, centerY = 103, x1 = 176, x2 = 304;
  const px = 83, py = 164, pw = 314, ph = 76, duration = 10;
  const left = (t) => 0.5 * (Math.cos(symmetric * t + 0.5) + Math.cos(antisymmetric * t + 0.5));
  const right = (t) => 0.5 * (Math.cos(symmetric * t + 0.5) - Math.cos(antisymmetric * t + 0.5));
  const traceGeometry = (f, start) => sample((u) => [px + pw * u, plotY(py, ph, f(start + duration * u))]);
  let lastWindow;
  function traces(offset) {
    if (offset === lastWindow) return {};
    lastWindow = offset;
    return { 'left-trace': { d: traceGeometry(left, offset) }, 'right-trace': { d: traceGeometry(right, offset) } };
  }
  const floor = centerY + 13;
  const box = (id, fill, stroke) => moving(id, 'rect', { y: centerY - 13, width: 26, height: 26, rx: 4, fill, stroke, 'stroke-width': 1.4 });
  return {
    title: 'Coupled springs', description: 'Two equal masses exchange oscillation amplitude as symmetric and antisymmetric modes drift out of phase.',
    drawing: support(421,floor,362,180) + support(59,floor,42,-90) + support(421,floor-42,42,90)
      + plot(px, py, pw, ph, [])
      + moving('left-trace', 'path', { stroke: teal, 'stroke-width': 1.15 })
      + moving('right-trace', 'path', { stroke: gold, 'stroke-width': 1.15 })
      + moving('left-spring', 'path', { stroke: blue, 'stroke-width': 1.2 })
      + moving('coupling', 'path', { stroke: blue, 'stroke-width': 1.2 })
      + moving('right-spring', 'path', { stroke: blue, 'stroke-width': 1.2 })
      + box('left', '#182725', teal) + box('right', '#29231c', gold)
      + moving('time', 'line', { y1: py, y2: py + ph, stroke: grid })
      + moving('left-marker', 'circle', { r: 3.5, fill: teal })
      + moving('right-marker', 'circle', { r: 3.5, fill: gold }),
    frame(t) {
      const first = x1 + a * left(t), second = x2 + a * right(t);
      const cursor = px + (t % duration) * pw / duration;
      // The window repeats on screen while the oscillators remain continuous.
      const offset = Math.floor(t / duration) * duration;
      return {
        'left-spring': { d: coil(59, centerY, first - 13, centerY, 7) }, coupling: { d: coil(first + 13, centerY, second - 13, centerY, 7) },
        'right-spring': { d: coil(second + 13, centerY, 421, centerY, 7) },
        left: { x: first - 13 }, right: { x: second - 13 },
        time: { x1: cursor, x2: cursor }, 'left-marker': { cx: cursor, cy: plotY(py, ph, left(t)) },
        'right-marker': { cx: cursor, cy: plotY(py, ph, right(t)) },
        ...traces(offset),
      };
    },
  };
}

function projectile({ support, blue, teal, gold, white, grid, shape, line, circle, path, sample, ticks }, moving) {
  const g = 9.81, speedX = 12.5, speedY = 8.5, scale = 14.6;
  const launchX = 82, baseline = 220, period = 2 * speedY / g;
  const position = (t) => [launchX + scale * speedX * t, baseline - scale * (speedY * t - g * t ** 2 / 2)];
  const landingX = position(period)[0];
  const arc = sample(position, 0, period);
  return {
    title: 'Projectile motion', description: 'A projectile in uniform gravity. Equally timed markers show the constant horizontal velocity.',
    drawing: support(427,baseline,374,180)
      + path(arc, teal, 1.3) + ticks(0, 7, 1, (i) => {
        const [x, y] = position(period * i / 7);
        return shape('line', { x1: x, y1: y, x2: x, y2: baseline, stroke: grid, 'stroke-dasharray': '2 5' }) + circle(x, y, 2.4, teal, '#101010');
      })
      + circle(launchX, baseline, 4, blue, '#101010') + circle(landingX, baseline, 4, blue, '#101010')
      + moving('velocity', 'path', { stroke: gold, 'stroke-width': 1.3 })
      + moving('projectile', 'circle', { r: 5.2, fill: white }),
    frame(t) {
      const s = Math.min(period, (0.25 + t * 0.59) % (period + 0.37));
      const [x, y] = position(s);
      const angle = Math.atan2(-speedY + g * s, speedX);
      const length = 2.75 * Math.hypot(speedX, -speedY + g * s);
      const vx = x + length * Math.cos(angle), vy = y + length * Math.sin(angle);
      const ax = 6 * Math.cos(angle - 0.48), ay = 6 * Math.sin(angle - 0.48);
      const bx = 6 * Math.cos(angle + 0.48), by = 6 * Math.sin(angle + 0.48);
      return { projectile: { cx: x, cy: y }, velocity: { d: `M${x} ${y}L${vx} ${vy}m${-ax} ${-ay}l${ax} ${ay}l${-bx} ${-by}` } };
    },
  };
}

function standingWave({ blue, teal, gold, grid, line, circle, path, sample, ticks }, moving) {
  const x = 56, y = 151, w = 368, amplitude = 45, omega = 2.9;
  const profile = (u) => Math.sin(3 * Math.PI * u);
  const wave = (u, phase) => [x + w * u, y + amplitude * profile(u) * Math.cos(phase)];
  const envelope = (sign) => sample((u) => [x + w * u, y + sign * amplitude * Math.abs(profile(u))]);
  return {
    title: 'Standing wave on a string', description: 'The third normal mode of a string with fixed ends. The highlighted antinodes oscillate around the stationary nodes.',
    drawing: line(x, y, x + w, y) + path(envelope(1), grid) + path(envelope(-1), grid)
      + ticks(0, 3, 1, (i) => circle(x + w * i / 3, y, i === 0 || i === 3 ? 4.5 : 3.2, blue, '#101010'))
      + moving('string', 'path', { stroke: teal, 'stroke-width': 1.6 })
      + Array.from({ length: 3 }, (_, i) => moving(`antinode-${i}`, 'circle', { cx: x + w * (2 * i + 1) / 6, r: 4, fill: gold })).join(''),
    frame(t) {
      const phase = omega * t + 0.45;
      const antinodes = Object.fromEntries(Array.from({ length: 3 }, (_, i) => [`antinode-${i}`, { cy: wave((2 * i + 1) / 6, phase)[1] }]));
      return { string: { d: sample((u) => wave(u, phase)) }, ...antinodes };
    },
  };
}

function keplerOrbit({ blue, teal, gold, white, grid, line, circle, path, sample }, moving) {
  const a = 145, e = 0.54, b = a * Math.sqrt(1 - e ** 2);
  const centerX = 240, centerY = 150, focusX = centerX + a * e, period = 9;
  const position = (anomaly) => [centerX + a * Math.cos(anomaly), centerY + b * Math.sin(anomaly)];
  function eccentricAnomaly(mean) {
    let E = mean;
    for (let i = 0; i < 7; i++) E -= (E - e * Math.sin(E) - mean) / (1 - e * Math.cos(E));
    return E;
  }
  const τ = 2 * Math.PI;
  const sector = (start, end) => `M${focusX} ${centerY}L${sample(position, start, end, 40).slice(1)}Z`;
  return {
    title: 'Kepler orbit', description: 'An ellipse traversed under inverse-square gravity. Shaded sectors sweep out equal areas in equal times.',
    drawing: line(centerX - a - 13, centerY, centerX + a + 13, centerY) + line(centerX, centerY - b - 9, centerX, centerY + b + 9)
      + moving('recent-sector', 'path', { fill: teal, 'fill-opacity': 0.15, stroke: teal, 'stroke-width': 0.9 })
      + moving('older-sector', 'path', { fill: blue, 'fill-opacity': 0.12, stroke: blue, 'stroke-width': 0.9 })
      + path(sample(position, 0, τ), blue, 1.2)
      + circle(centerX - a * e, centerY, 3, grid, '#101010') + circle(focusX, centerY, 10, gold) + circle(focusX, centerY, 5, 'none', gold)
      + moving('planet', 'circle', { r: 5.4, fill: white }),
    frame(t) {
      const mean = (0.83 + τ * t / period) % τ, span = 0.48;
      const now = eccentricAnomaly(mean), [cx, cy] = position(now);
      return {
        planet: { cx, cy }, 'recent-sector': { d: sector(eccentricAnomaly(mean - span), now) },
        'older-sector': { d: sector(eccentricAnomaly(mean - Math.PI - span), eccentricAnomaly(mean - Math.PI)) },
      };
    },
  };
}

const studies = [doublePendulum, springMass, harmonicOscillator, coupledSprings, projectile, standingWave, keplerOrbit];

module.exports = studies.map((study) => {
  const svg = renderPhysics(study);
  const source = `// Run this file with Node to render a standalone SVG.\n\n${renderPhysics}\n\n${study}\n\nprocess.stdout.write(renderPhysics(${study.name}));\n`;
  return { title: svg.match(/<title[^>]*>([^<]+)<\/title>/)[1], source, svg };
});
