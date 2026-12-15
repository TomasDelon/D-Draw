'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const studies = require('./physics.cjs');

const near = (a, b, tolerance) => assert.ok(Math.abs(a - b) <= tolerance, `${a} vs ${b}`);

function runtime(record, reduced = true) {
  const nodes = new Map(Array.from(record.svg.matchAll(/<([a-z]+) id="([^"]+)"([^>]*?)\/?\s*>/g), ([, , id, raw]) => {
    const attributes = Object.fromEntries(Array.from(raw.matchAll(/([\w-]+)="([^"]*)"/g), ([, key, value]) => [key, value]));
    const handlers = {};
    return [id, {
      attributes, handlers,
      setAttribute: (key, value) => { attributes[key] = String(value); },
      addEventListener: (name, handler) => { handlers[name] = handler; },
    }];
  }));
  const motion = { matches: reduced, addEventListener: (name, callback) => { motion[name] = callback; } };
  const button = nodes.get('playback');
  const document = {
    hidden: false,
    documentElement: { querySelector: (selector) => nodes.get(selector.slice(1)) },
    addEventListener: (name, callback) => { document[name] = callback; },
  };
  let queued;
  let time = 0;
  vm.runInNewContext(record.svg.match(/<!\[CDATA\[([\s\S]*)\]\]>/)[1], {
    document, matchMedia: () => motion,
    requestAnimationFrame: (fn) => { queued = fn; return 1; },
    cancelAnimationFrame: () => { queued = undefined; },
  });
  return {
    button, document, motion, queued: () => Boolean(queued),
    value: (id, attr) => nodes.get(id).attributes[attr],
    get: (id, attr) => Number(nodes.get(id).attributes[attr]),
    tick(milliseconds = 16) {
      time += milliseconds;
      if (queued) {
        const run = queued;
        queued = undefined;
        run(time);
      }
    },
  };
}

function study(title) {
  const record = studies.find((entry) => entry.title === title);
  const scene = runtime(record, false);
  scene.tick(0);
  return scene;
}

test('standalone authoring source reproduces all SVGs exactly', () => {
  assert.equal(studies.length, 7);
  for (const { title, source, svg } of studies) {
    let written;
    vm.runInNewContext(source, { process: { stdout: { write: (value) => { written = value; } } } });
    assert.equal(written, svg, title);
    assert.ok(svg.includes('viewBox="0 0 480 300"'));
    assert.ok(svg.includes('#101010'));
    assert.doesNotMatch(svg, /href=|NaN|Infinity|<!--/);
  }
});

test('each study respects reduced motion, toggles with keyboard and click, and sleeps in hidden documents', () => {
  for (const record of studies) {
    const scene = runtime(record);
    assert.equal(scene.queued(), false, record.title);
    assert.equal(scene.button.attributes['aria-label'], 'Play animation');
    let prevented = false;
    scene.button.handlers.keydown({ key: ' ', preventDefault: () => { prevented = true; } });
    assert.ok(prevented);
    assert.equal(scene.queued(), true);
    for (let i = 0; i < 720; i++) scene.tick();
    assert.equal(scene.button.attributes['aria-label'], 'Pause animation');
    scene.document.hidden = true;
    scene.document.visibilitychange();
    assert.equal(scene.queued(), false);
    scene.document.hidden = false;
    scene.document.visibilitychange();
    assert.equal(scene.queued(), true);
    scene.button.handlers.click();
    assert.equal(scene.queued(), false);
    scene.motion.matches = false;
    scene.motion.change();
    assert.equal(scene.queued(), true);
  }
});

test('double pendulum keeps rigid lengths and nearly conserves mechanical energy', () => {
  const scene = study('Double pendulum');
  const angle = () => {
    const x = scene.get('hinge', 'cx'), y = scene.get('hinge', 'cy');
    const u = scene.get('outer-mass', 'cx'), v = scene.get('outer-mass', 'cy');
    near(Math.hypot(x - 240, y - 110), 72 * 1.02, 0.002);
    near(Math.hypot(u - x, v - y), 72 * 0.84, 0.002);
    assert.ok(v > 7 && v < 293 && u > 7 && u < 473);
    return [Math.atan2(x - 240, y - 110), Math.atan2(u - x, v - y)];
  };
  const energy = ([a, b], [va, vb]) => {
    const l1 = 1.02, l2 = 0.84, m1 = 1.2, m2 = 0.9, g = 9.81;
    const kinetic = ((m1 + m2) * (l1 * va) ** 2 + m2 * (l2 * vb) ** 2) / 2
      + m2 * l1 * l2 * va * vb * Math.cos(a - b);
    return kinetic - g * ((m1 + m2) * l1 * Math.cos(a) + m2 * l2 * Math.cos(b));
  };
  const expected = energy([1.73, 1.09], [0, 0.8]);
  for (let i = 0; i < 3600; i++) {
    scene.tick(1000 / 60);
    angle();
  }
  // Recover the simulation factory from the actual editable source and use its
  // fixed-step advance function directly for a long energy-conservation check.
  const source = studies[0].source.replace(
    'const study = makeStudy(tools, (id, tag, attr) => {',
    'return makeStudy(tools, () => ""); const study = makeStudy(tools, (id, tag, attr) => {',
  ).replace('process.stdout.write(renderPhysics(doublePendulum));', 'renderPhysics(doublePendulum);');
  const model = vm.runInNewContext(source);
  let state = model.initial;
  let worst = 0;
  for (let i = 0; i < 240 * 60; i++) {
    state = model.advance(state, 1 / 240);
    const actual = energy(state.slice(0, 2), state.slice(2));
    worst = Math.max(worst, Math.abs(actual - expected));
  }
  assert.ok(worst < 0.0001, `absolute energy drift ${worst}`);
});

test('analytical studies solve the spring equations and preserve phase-circle radius', () => {
  const spring = study('Vertical spring and mass');
  const duration = Math.PI / (2 * Math.sqrt(18 / 1.4));
  for (let i = 0; i < 24; i++) spring.tick(duration * 1000 / 24);
  near(spring.get('center', 'cy'), 165 + 49 * Math.cos(0.9 + Math.PI / 2), 0.001);
  assert.match(spring.value('spring', 'd'), new RegExp(`L135 ${spring.value('mass', 'y').replace('.', '\\.')}$`));

  const oscillator = study('Harmonic oscillator');
  for (let i = 0; i < 180; i++) {
    oscillator.tick();
    near(Math.hypot(oscillator.get('phase', 'cx') - 127, oscillator.get('phase', 'cy') - 153), 72, 0.001);
  }

  assert.equal(spring.value('spring','d').split('C').length-1,36)
  const coupled = study('Coupled springs');
  const floor=Number(studies.find(s=>s.title==='Coupled springs').svg.match(/translate\(421 (\d+)\) rotate\(180/)[1])
  for(const id of ['left','right'])near(coupled.get(id,'y')+coupled.get(id,'height'),floor,0)

  for (let i = 0; i < 660; i++) coupled.tick();
  const t = 660 * 0.016;
  const symmetric = Math.cos(Math.sqrt(5) * t + 0.5);
  const antisymmetric = Math.cos(Math.sqrt(8.3) * t + 0.5);
  const left = (coupled.get('left', 'x') + 13 - 176) / 34;
  const right = (coupled.get('right', 'x') + 13 - 304) / 34;
  near(left + right, symmetric, 0.00005);
  near(left - right, antisymmetric, 0.00005);
  assert.match(coupled.value('left-trace', 'd'), /^M83 /);
});

test('projectile follows the ballistic parabola and Kepler sectors sweep at equal rates', () => {
  const shot = study('Projectile motion');
  for (let i = 1; i < 90; i++) {
    shot.tick();
    const t = 0.25 + i * 0.016 * 0.59;
    near(shot.get('projectile', 'cx'), 82 + 14.6 * 12.5 * t, 0.001);
    near(shot.get('projectile', 'cy'), 220 - 14.6 * (8.5 * t - 9.81 * t ** 2 / 2), 0.001);
  }
  const orbit = study('Kepler orbit');
  const area = (d) => {
    const points = Array.from(d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g), ([, x, y]) => [Number(x), Number(y)]);
    return Math.abs(points.reduce((sum, [x, y], i) => {
      const [u, v] = points[(i + 1) % points.length];
      return sum + (x * v - y * u) / 2;
    }, 0));
  };
  const expected = 145 ** 2 * Math.sqrt(1 - 0.54 ** 2) * 0.48 / 2;
  for (let i = 0; i < 640; i++) {
    orbit.tick();
    near(area(orbit.value('recent-sector', 'd')), expected, 2);
    near(area(orbit.value('older-sector', 'd')), expected, 2);
  }
});

test('standing string maintains its fixed endpoints and interior nodes', () => {
  const wave = study('Standing wave on a string');
  for (let i = 1; i < 80; i++) {
    wave.tick();
    const points = Array.from(wave.value('string', 'd').matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g), ([, x, y]) => [Number(x), Number(y)]);
    for (const index of [0, 40, 80, 120]) near(points[index][1], 151, 0.001);
    for (let n = 0; n < 3; n++) near(wave.get(`antinode-${n}`, 'cy'), 151 + 45 * (-1) ** n * Math.cos(2.9 * i * 0.016 + 0.45), 0.001);
  }
});
