const assert = require('node:assert/strict');
const { test } = require('node:test');
const mapping = require('./lab-map.cjs');
const api = require('./lab-api.cjs')('dark');
const frame = (scene, t = 0, state = {}) => scene.frame(t, state).observations;
const near = (actual, expected, tolerance = 1e-8) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} vs ${expected}`);
const point = (actual, expected) => expected.forEach((value, i) => near(actual[i], value));

test('diagonal motion carries basis, selected point and signed area through a segment', () => {
  const scene = mapping('linearMap(1,0,0,cos(2*pi*t),.5,.75)', api);
  assert.deepEqual(frame(scene).image, [.5, .75]);
  const singular = frame(scene, .25);
  near(singular.signedArea, 0);
  assert.equal(singular.rank, 1);
  assert.equal(singular.inverse, 'nonunique');
  assert.deepEqual(singular.collapse, [[-1, 0], [1, 0]]);
  const reversed = frame(scene, .5);
  assert.equal(reversed.orientation, 'reversed');
  near(reversed.signedArea, -1);
  assert.deepEqual(reversed.image, [.5, -.75]);
  assert.deepEqual(frame(scene, 1), frame(scene));
});

test('linear drags preserve correspondence and stop the inverse at rank loss', () => {
  const scene = mapping('linearMap(1,0,0,1,.5,-.5)', api);
  const position = (x, y, state = {}, shift = false) => ({ x, y, state, t: 0, shift });
  const image = position(575.5, 212.5);
  const moved = scene.drag(504.5, 212.5, {}, 0, image);
  point(frame(scene, 0, moved).input, [-.5, -.5]);

  const basis = position(540, 106, {}, true);
  const singular = scene.drag(611, 177, {}, 0, basis);
  point(frame(scene, 0, singular).columns[1], [1, 0]);
  assert.equal(frame(scene, 0, singular).rank, 1);
  assert.equal(scene.drag(585, 180, singular, 0, position(540, 177, singular)), singular);
  const nearBasis = scene.drag(601, 178, {}, 0, basis);
  assert.equal(frame(scene, 0, nearBasis).rank, 1);
  const reversed = scene.drag(611, 248, singular, 0, basis);
  near(frame(scene, 0, reversed).signedArea, -1);
  assert.equal(frame(scene).domainPixelsPerUnit, frame(scene).imagePixelsPerUnit);
});

test('shear, anisotropic scaling, rotation and a scalar map have the appropriate real eigenlines', () => {
  const shear = frame(mapping('linearMap(1,1,0,1,.5,1)', api));
  point(shear.image, [1.5, 1]);
  assert.equal(shear.eigenlines.kind, 'repeated');
  near(shear.eigenlines.repeated, 1);
  near(Math.abs(shear.eigenlines.lines[0].direction[0]), 1);
  const stretch = frame(mapping('linearMap(2,0,0,.5)', api));
  assert.deepEqual(stretch.eigenlines.lines.map(line => line.value), [2, .5]);
  assert.equal(frame(mapping('linearMap(0,-1,1,0)', api)).eigenlines.kind, 'none');
  assert.equal(frame(mapping('linearMap(2,0,0,2)', api)).eigenlines.kind, 'all');
  assert.equal(frame(mapping('linearMap(0,0,0,0)', api)).rank, 0);
});

test('complex squaring maps an entire vertical line and exposes both inverse branches', () => {
  const scene = mapping('complexMap(square,1,0,1,pi,principal)', api);
  point(frame(scene).image, [1, 0]);
  point(frame(scene, .5).image, [1, 0]);
  assert.deepEqual(frame(scene).gridProbe, [[0, -2], [1, 0], [0, 2]]);
  assert.deepEqual(frame(scene).preimages, [[1, 0], [-1, 0]]);
  assert.equal(frame(scene).inverse, 'two preimages');
  assert.notEqual(frame(scene).domainPixelsPerUnit, frame(scene).imagePixelsPerUnit);
  near(frame(scene).domainPixelsPerUnit, 71);
  near(frame(scene).imagePixelsPerUnit, 28);
  const start = { x: 568, y: 177, state: {}, t: 0 };
  const drag = map => frame(map, 0, map.drag(652, 177, {}, 0, start));
  point(drag(scene).input, [2, 0]);
  point(drag(mapping('complexMap(square,1,0,1,pi,opposite)', api)).input, [-2, 0]);
  point(frame(scene, 0, scene.drag(515, 177, {}, 0, start)).image, [-.8928571428571429, 0]);
});

test('principal square root and logarithm jump across the negative real ray', () => {
  for (const kind of ['sqrt', 'log']) {
    const scene = mapping(`complexMap(${kind},1,0,1,pi,principal)`, api);
    const above = frame(scene, .5 - 1e-5);
    const on = frame(scene, .5);
    const below = frame(scene, .5 + 1e-5);
    assert.ok(above.image[1] > .99 && below.image[1] < -.99);
    near(on.image[1], kind === 'sqrt' ? 1 : Math.PI);
    assert.ok(on.gridPathCount > 14);
    assert.equal(on.cut, Math.PI);
    assert.ok(!/NaN|Infinity/.test(scene.frame(.5, {}).svg));
  }
  assert.throws(() => mapping('complexMap(log,0)', api), /zero/i);
  assert.deepEqual(frame(mapping('complexMap(sqrt,0)', api)).image, [0, 0]);
});

test('one continuation winding changes the root sign and adds a signed logarithm period', () => {
  for (const direction of [1, -1]) {
    const make = kind => mapping(`complexMap(${kind},1,0,${direction},pi,continuation)`, api);
    const root = make('sqrt'), log = make('log');
    point(frame(root, 1).image, [-1, 0]);
    near(frame(log, 1).image[1], direction * 2 * Math.PI);
    near(frame(log, .5).image[1], direction * Math.PI);
    assert.equal(frame(root, 1).loopCloses, false);
  }
  const trip = mapping('complexMap(log,1,0,1,pi,continuation,roundtrip)', api);
  near(frame(trip, .5).image[1], 2 * Math.PI);
  point(frame(trip, 1).image, [0, 0]);
  assert.equal(frame(trip).loopCloses, true);
});

test('logarithm continuation lifts successive drag angles and refuses zero', () => {
  const scene = mapping('complexMap(log,1,0,0,pi/2,continuation)', api);
  const start = { x: 251, y: 177, state: {}, t: 0 };
  let state = {};
  for (const [x, y] of [[180, 106], [109, 177], [180, 248], [251, 177]]) {
    state = scene.drag(x, y, state, 0, start);
  }
  near(frame(scene, 0, state).image[1], 2 * Math.PI);
  assert.equal(scene.drag(180, 177, state, 0, start), state);
});

test('mapped slit grids contain separate SVG subpaths on both sides of the discontinuity', () => {
  for (const [kind, maxStep] of [['sqrt', 30], ['log', 80]]) {
    const scene = mapping(`complexMap(${kind},1,0,1,pi/2,principal)`, api);
    const { svg, observations } = scene.frame(0, {});
    const gridPath = [...svg.matchAll(/<path d="([^"]+)"/g)]
      .find(([, d]) => d.split('M').length - 1 === observations.gridPathCount);
    assert.ok(gridPath, 'all separated pieces are rendered as SVG subpaths');
    for (const piece of gridPath[1].slice(1).split('M')) {
      const points = piece.split('L').map(pair => pair.split(' ').map(Number));
      for (let i = 1; i < points.length; i++) {
        assert.ok(Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]) < maxStep);
      }
    }
  }
});
