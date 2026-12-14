const assert = require('node:assert/strict');
const { test } = require('node:test');
const physics = require('./lab-physics.cjs');
const api = require('./lab-api.cjs')('dark');
const near = (actual, expected, tolerance = 1e-6) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected} (±${tolerance})`);
const observe = (scene, phase = 0, state = {}) => scene.frame(phase, state).observations;

test('flow integrates the oscillator through both time directions and keeps its tracer on the orbit', () => {
  const scene = physics('flow(y,-x,1,0,2,2*pi,.05)', api);
  const a = observe(scene, .25);
  near(a.x, 0);
  near(a.y, -1);
  near(a.backwardEnd[0], 1);
  near(a.backwardEnd[1], 0);
  near(a.oscillatorEnergy, .5);
  near(a.vx, -1);
  const start = { x: 426, y: 180, t: 0, state: {} };
  near(observe(scene, 0, scene.drag(440, 87, {}, 0, start)).oscillatorEnergy, .5);
});

test('pendulum approaches small-angle period scaling, departs at large angle and loses energy with damping', () => {
  const short = observe(physics('pendulum(1,1,0,4,.08)', api));
  const long = observe(physics('pendulum(1,4,0,4,.08)', api));
  near(short.period, 2.0061, .001);
  near(long.period / short.period, 2, .0001);
  const large = observe(physics('pendulum(100,1,0,4,.08)', api));
  assert.ok(large.period > 1.2 * large.smallAnglePeriod);
  assert.ok(large.energyDrift < .002);
  assert.ok(large.energyDrift < large.coarseEnergyDrift);
  const damped = physics('pendulum(75,1,.4,4,.05)', api);
  let previous = Infinity;
  for (let i = 0; i <= 100; i++) {
    const { energy } = observe(damped, i / 100);
    assert.ok(energy <= previous + 1e-8);
    previous = energy;
  }
  assert.ok(previous < 1);
  const scene = physics('pendulum(45)', api);
  const state = scene.drag(175, 230, {}, .4);
  near(observe(scene, .4, state).angle, Math.atan2(30, 85));
  near(observe(scene, .4, state).time, 0);
  assert.notEqual(observe(scene, .6, state).angle, observe(scene, .4, state).angle);
});

test('optics preserves Snell and reflection angles through the critical boundary', () => {
  const critical = 'asin(2/3)*180/pi';
  const at = (angle, indices = '1.5,1') => observe(physics('optics(' + indices + ',' + angle + ')', api));
  near(at(0).thetaTransmitted, 0);
  const below = at(critical + '-.001');
  near(below.thetaReflected, below.thetaIncident);
  near(Math.sin(below.thetaTransmitted), 1.5 * Math.sin(below.thetaIncident));
  near(at(critical).thetaTransmitted, Math.PI / 2);
  assert.equal(at(critical + '+.001').thetaTransmitted, null);
  const reverse = at(60, '1,1.5');
  near(Math.sin(reverse.thetaTransmitted), Math.sqrt(3) / 3);
  assert.equal(reverse.criticalAngle, null);
  const scene = physics('optics(1.5,1,25,60)', api);
  near(observe(scene, .25).thetaIncident, Math.asin(2 / 3));
  assert.equal(observe(scene, .5).thetaTransmitted, null);
  const start = { ...observe(scene), x: observe(scene).impactX, y: 180, t: 0, state: {} };
  near(observe(scene, 0, scene.drag(360, 180, {}, 0, start)).thetaIncident, 0);
  const paused = .25;
  const pausedHit = observe(scene, paused).impactX;
  const update = scene.drag(360, 180, {}, paused, { x: pausedHit, y: 180, t: paused, state: {} });
  near(observe(scene, paused, update).thetaIncident, 0);
  assert.deepEqual(scene.drag(400, 180, {}, 0, { x: 550, y: 310, state: {}, t: 0 }), {});
});

test('rotating vectors agree with an independent sum and close a square-wave loop', () => {
  const scene = physics('waves(1,0,term(1,1,0),term(1/3,3,0),term(1/5,5,0))', api);
  for (const t of [.038, .117, .414, .917]) {
    const expected = Math.sin(2 * Math.PI * t) + Math.sin(6 * Math.PI * t) / 3 + Math.sin(10 * Math.PI * t) / 5;
    near(observe(scene, t).endpoint[1], expected);
    near(observe(scene, t).value, expected);
  }
  assert.deepEqual(observe(scene).magnitudes, [1, 1/3, 1/5]);
  near(observe(scene).value, observe(scene, 1).value);
  assert.ok(observe(scene, .085).value > Math.PI / 4);
  const staged = physics('waves(1,1,term(1,1,0),term(1/3,3,0),term(1/5,5,0))', api);
  assert.deepEqual(observe(staged).gains, [1, 0, 0]);
  assert.deepEqual(observe(staged, 1).gains, [1, 0, 0]);
  assert.deepEqual(observe(staged, .84).gains, [1, 1, 1]);
  assert.equal(observe(staged).spectrumVisible, false);
  assert.equal(observe(staged, .84).spectrumVisible, true);
});

test('seven odd harmonics render and sum with a readable spectrum', () => {
  const scene = physics('waves(1,1,odd(7))', api);
  const frame = scene.frame(.84, {});
  assert.deepEqual(frame.observations.magnitudes, [1, 1/3, 1/5, 1/7, 1/9, 1/11, 1/13]);
  near(frame.observations.value, Array.from({length: 7}, (_, i) => {
    const k = 2 * i + 1;
    return Math.sin(2 * Math.PI * k * .84) / k;
  }).reduce((a, b) => a + b, 0));
  assert.match(frame.svg, /Frequency \(Hz\)/);
  assert.match(frame.svg, />13<\/text>/);
  assert.throws(() => physics('waves(1,0,odd(8))', api));
});

test('mirror optics edits the angle and never displays transmission', () => {
  const scene = physics('optics(1.5,1,25,60,1,mirror)', api);
  const initial = observe(scene);
  const state = scene.drag(360, 180, {}, 0, {x: initial.impactX, y: 180, t: 0, state: {}});
  near(observe(scene, 0, state).thetaIncident, 0);
  for (const phase of [0, .25, .5, .75]) {
    const frame = scene.frame(phase, state);
    near(frame.observations.thetaReflected, frame.observations.thetaIncident);
    assert.equal(frame.observations.thetaTransmitted, null);
    assert.match(frame.svg, /Mirror/);
    assert.doesNotMatch(frame.svg, /Transmission|Total internal reflection|Medium 2/);
  }
});

test('two authored frequencies beat, cancellation is exact and undersampling is flagged', () => {
  const beat = physics('waves(2,0,term(1,5,90),term(1,5.5,90))', api);
  near(observe(beat).value, 2);
  near(observe(beat, .5).value, 0);
  near(observe(beat, 1).value, 2);
  near(observe(beat).beatFrequency, .5);
  const revised = observe(physics('waves(2,0,term(1,5,90),term(.75,5.75,90))', api));
  near(revised.value, 1.75);
  near(revised.beatFrequency, .75);
  assert.equal(revised.loopCloses, false);
  near(observe(physics('waves(1,0,term(1,1,90),term(1,1,270))', api), .319).value, 0);
  assert.equal(observe(physics('waves(1,0,term(1,100,0))', api)).resolved, false);
});

test('expression-defined flow agrees with the saddle solution and stops before exits and poles', () => {
  const fine = observe(physics('flow(x,-y,.5,.5,2,.5,.1)', api), 1);
  near(fine.x, .8243606354);
  near(fine.y, .3032653299);
  near(fine.backwardEnd[0], .3032653299);
  near(fine.backwardEnd[1], .8243606354);
  const finer = observe(physics('flow(x,-y,.5,.5,2,.5,.05)', api), 1);
  assert.ok(finer.stepDifference < fine.stepDifference);
  const exit = observe(physics('flow(x,-y,1,1,2,2,.1)', api), 1);
  assert.equal(exit.forwardStop, 'domain exit');
  assert.equal(exit.backwardStop, 'domain exit');
  assert.ok(exit.x <= 2);
  assert.equal(observe(physics('flow(1/x,1,0,0)', api)).forwardStop, 'singularity');
  const crossing = observe(physics('flow(1,x/x,-.25,0,2,1,.2)', api), 1);
  assert.equal(crossing.forwardStop, 'singularity');
  assert.ok(crossing.x < 0);
  const tangential = observe(physics('flow(1,(x*x-.0246*x+.00015129)/(x*x-.0246*x+.00015129),-.25,0,2,1,.2)', api), 1);
  assert.equal(tangential.forwardStop, 'singularity');
  assert.ok(tangential.x < .0123);
  const nearMiss = observe(physics('flow(1,1/(x*x+.0001),-.25,0,2,.1,.02)', api), 1);
  assert.notEqual(nearMiss.forwardStop, 'singularity');
  const equilibrium = observe(physics('flow(y,-x,0,0)', api), .5);
  assert.deepEqual([equilibrium.x, equilibrium.y, equilibrium.vx, equilibrium.vy], [0, 0, 0, -0]);
});

test('quiet wave drawings still show numerical warnings', () => {
  const quietApi = require('./lab-api.cjs')('dark', {}, 1, 1, 'quiet');
  const unresolved = physics('waves(1,0,term(1,100,0))', quietApi);
  assert.match(unresolved.frame(0, {}).svg, /Unresolved waveform/);
  const discontinuous = physics('waves(2,0,term(1,5.75,90))', quietApi);
  assert.match(discontinuous.frame(0, {}).svg, /Open time interval/);
});
