const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sdkPath = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(__dirname, '../sdk');
const {
  sampleDrawing, createRevision, reviseRevision, verifyRevision, shareRevision, recoverRevision,
} = require(path.join(sdkPath, 'index.cjs'));
const studies = path.resolve(__dirname, '../sdk/examples/studies');

function source(key) {
  return fs.readFileSync(path.join(studies, 'cycle-science-' + key + '.dd'), 'utf8');
}

function near(actual, expected, message) {
  assert.ok(Math.abs(actual - expected) <= 1e-6, `${message}: ${actual} vs ${expected}`);
}

function point(actual, [x, y], message) {
  near(actual[0], x, message + ' x');
  near(actual[1], y, message + ' y');
}

function edit(input, format, changes) {
  const first = createRevision(input, {format});
  const reopen = revision => recoverRevision(shareRevision(revision.manifest, revision.artifact));
  const recovered = reopen(first);
  assert.equal(recovered.manifest.source.input, input);
  let replacement = input;
  for (const [before, after] of changes) {
    assert.equal(replacement.split(before).length, 2, 'unique edit target ' + before);
    replacement = replacement.replace(before, after);
  }
  const next = reviseRevision(recovered.manifest, [{op: 'replace', path: '/input', value: replacement}]);
  assert.equal(next.manifest.parentRevisionId, first.manifest.revisionId);
  assert.notEqual(next.manifest.artifact.sha256, first.manifest.artifact.sha256);
  assert.ok(verifyRevision(next.manifest, next.artifact).artifactVerified);
  assert.equal(reopen(next).manifest.source.input, replacement);
  return replacement;
}

function checkCubic(input, coefficient) {
  for (const x of [-2, -1, 0, 1, 2, ...[-1, 1].map(sign => sign * Math.sqrt(coefficient / 3))]) {
    const phase = Math.acos(-x / 2) / (2 * Math.PI);
    const {points, slopes} = sampleDrawing(input, phase).observations;
    point(points.P, [x, x ** 3 - coefficient * x], 'cubic tangent incidence');
    near(slopes.P, 3 * x ** 2 - coefficient, 'cubic tangent derivative');
  }
}

const cubic = source('cubic-tangent');
checkCubic(cubic, 3);
checkCubic(edit(cubic, 'interactive-svg', [
  ['[0,-3,0,1]', '[0,-.75,0,1]'],
  ['(-1,2) and (1,-2)', '(-.5,.25) and (.5,-.25)'],
]), .75);

function checkForces(input, magnitude) {
  for (const [phase, force] of [[0, [0, -magnitude]], [.25, [magnitude, 0]], [.5, [0, magnitude]]]) {
    const {points} = sampleDrawing(input, phase).observations;
    point(points.O, [1, -1], 'common tail');
    point(points.F1, [4, 0], 'fixed force tip');
    point(points.F2, [1 + force[0], -1 + force[1]], 'variable force tip');
    point(points.Resultant, [4 + force[0], force[1]], 'resultant tip');
  }
}

const forces = source('force-resultant');
checkForces(forces, 2);
checkForces(edit(forces, 'interactive-svg', [
  ['arc(O,2,-90,90)', 'arc(O,3,-90,90)'],
  ['vector(O,Resultant).tertiary', 'vector(O,Resultant).warning'],
]), 3);

const radians = degrees => degrees * Math.PI / 180;
const subtract = (a, b) => a.map((value, index) => value - b[index]);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
const unit = v => v.map(value => value / Math.hypot(...v));

function checkReflection(input, angle) {
  const {points} = sampleDrawing(input, 0).observations;
  point(points.P, [0, 0], 'mirror crossing');
  point(points.S, [-3, 4], 'incident source stays fixed');
  const normal = [-Math.sin(angle), Math.cos(angle)];
  const outward = unit(subtract(points.N, points.P));
  point(outward, normal, 'mirror normal');
  const incoming = unit(subtract(points.P, points.S));
  const outgoing = unit(subtract(points.R, points.P));
  point(outgoing, incoming.map((value, i) => value - 2 * dot(incoming, normal) * normal[i]), 'reflected direction');
  near(Math.acos(dot(outgoing, outward)), Math.acos(-dot(incoming, outward)), 'angles from normal');
}

const mirror = source('mirror-reflection');
checkReflection(mirror, 0);
checkReflection(edit(mirror, 'static-svg', [['rotate(E,0,P)', 'rotate(E,20,P)']]), radians(20));

function checkPhasors(input, origin, offset) {
  for (let i = 0; i <= 8; i++) {
    const theta = 2 * Math.PI * i / 8;
    const a = [2 * Math.cos(theta), 2 * Math.sin(theta)];
    const b = [Math.cos(theta + offset), Math.sin(theta + offset)];
    const {points} = sampleDrawing(input, i / 8).observations;
    point(points.O, origin, 'phasor common tail');
    point(subtract(points.A, origin), a, 'first phasor');
    point(subtract(points.B, origin), b, 'second phasor');
    point(subtract(points.Sum, origin), [a[0] + b[0], a[1] + b[1]], 'phasor sum');
    point(subtract(points.Projected, origin), [0, a[1] + b[1]], 'vertical component');
  }
}

const phasors = source('phasors');
checkPhasors(phasors, [2, 1], Math.PI / 3);
checkPhasors(edit(phasors, 'animated-svg', [['O=(2,1)', 'O=(-1,2)'], ['rotate(Half,60,O)', 'rotate(Half,90,O)']]), [-1, 2], Math.PI / 2);

function checkCircularMotion(input, radius) {
  const omega = 2 * Math.PI / 3;
  for (let i = 0; i <= 12; i++) {
    const theta = 2 * Math.PI * i / 12;
    const {points} = sampleDrawing(input, i / 12).observations;
    const radial = [radius * Math.cos(theta), radius * Math.sin(theta)];
    point(subtract(points.P, points.O), radial, 'circular position');
    const velocity = subtract(points.Velocity, points.P).map(value => value / .35);
    const acceleration = subtract(points.Acceleration, points.P).map(value => value / .12);
    point(velocity, [-omega * radial[1], omega * radial[0]], 'velocity at moving particle');
    point(acceleration, radial.map(value => -(omega ** 2) * value), 'acceleration at moving particle');
    near(dot(radial, velocity), 0, 'tangent perpendicular to radius');
    near(dot(unit(radial), unit(acceleration)), -1, 'centripetal direction');
  }
}

const circular = source('circular-motion');
checkCircularMotion(circular, 2);
checkCircularMotion(edit(circular, 'animated-svg', [['on(O,2,0)', 'on(O,3,0)'], ['circle(O,2)', 'circle(O,3)']]), 3);

function checkSine(input, period) {
  for (let i = 0; i <= 8; i++) {
    const x = Math.PI * (1 + Math.cos(2 * Math.PI * i / 8));
    const {points, slopes} = sampleDrawing(input, i / 8).observations;
    point(points.P, [x, Math.sin(x)], 'sine tangent incidence');
    near(slopes.P, Math.cos(x), 'sine tangent derivative');
  }
  const {artifact} = createRevision(input, {format: 'animated-svg'});
  assert.match(artifact, new RegExp(`dur="${period}s"`));
  assert.doesNotMatch(artifact, /<script\b/i);
}

const sine = source('sine-tangent');
checkSine(sine, 6);
checkSine(edit(sine, 'animated-svg', [['time(6)', 'time(4)']]), 4);

function checkIntegral(input, root, areas) {
  const {svg, observations: {points}} = sampleDrawing(input, 0);
  assert.match(svg, />Negative<\/text>/);
  assert.match(svg, />Positive<\/text>/);
  assert.match(svg, /stroke-dasharray=/);
  point(points.Zero, [root, 0], 'integrand zero');
  point(points.Left, [-1, -1 - root], 'left endpoint');
  point(points.Right, [3, 3 - root], 'right endpoint');
  near((root + 1) * points.Left[1] / 2, areas[0], 'negative signed area');
  near((3 - root) * points.Right[1] / 2, areas[1], 'positive signed area');
}

const integral = source('signed-integral');
checkIntegral(integral, 1, [-2, 2]);
checkIntegral(edit(integral, 'static-svg', [['Intercept=(0,-1)', 'Intercept=(0,0)']]), 0, [-.5, 4.5]);

function checkSemicircle(input, center, radius) {
  for (const [phase, angle] of [[0, 0], [.25, Math.PI / 2], [.5, Math.PI]]) {
    const {points} = sampleDrawing(input, phase).observations;
    point(points.O, center, 'semicircle center');
    point(subtract(points.P, center), [radius * Math.cos(angle), radius * Math.sin(angle)], 'upper arc position');
    point(subtract(points.Top, center), [0, radius], 'top tangency');
    near(points.TangentLeft[1], points.Top[1], 'horizontal tangent left');
    near(points.TangentRight[1], points.Top[1], 'horizontal tangent right');
  }
  let length = 0;
  let previous = sampleDrawing(input, 0).observations.points.P;
  for (let i = 1; i <= 24; i++) {
    // Undo the cosine easing so the samples form equal angular intervals.
    const phase = Math.acos(1 - 2 * i / 24) / (2 * Math.PI);
    const current = sampleDrawing(input, phase).observations.points.P;
    length += Math.hypot(...subtract(current, previous));
    previous = current;
  }
  near(length, 48 * radius * Math.sin(Math.PI / 48), 'inscribed chord sum tends to πR');
}

const arc = source('semicircle-tangent');
checkSemicircle(arc, [2, 1], 1);
checkSemicircle(edit(arc, 'static-svg', [
  ['O=(2,1)', 'O=(2,0)'], ['arc(O,1,0,180)', 'arc(O,1.5,0,180)'],
  ['shift(O,0,1)', 'shift(O,0,1.5)'],
]), [2, 0], 1.5);

function checkTaylor(input, a) {
  const {points} = sampleDrawing(input, 0).observations;
  point(points.A, [a, a ** 2], 'Taylor center');
  point(points.T0, [0, -(a ** 2)], 'linear approximation at zero');
  point(points.T2, [2, 4 * a - a ** 2], 'linear approximation at two');
  near((points.T2[1] - points.T0[1]) / 2, 2 * a, 'matched derivative');
  for (const x of [0, .5, 1, 1.5, 2]) {
    const t = x / 2;
    const bezier = [0, 1].map(i => (1 - t) ** 2 * points.Start[i]
      + 2 * (1 - t) * t * points.Control[i] + t ** 2 * points.End[i]);
    point(bezier, [x, x ** 2], 'shared quadratic trace');
    near(points.T0[1] + t * (points.T2[1] - points.T0[1]) + (x - a) ** 2,
      x ** 2, 'second-order Taylor identity');
  }
}

const taylor = source('quadratic-taylor');
checkTaylor(taylor, 1);
checkTaylor(edit(taylor, 'static-svg', [['A=(1,1)', 'A=(.5,.25)']]), .5);

function checkEllipse(input, b) {
  for (let i = 0; i <= 8; i++) {
    const theta = 2 * Math.PI * i / 8;
    const position = [2 * Math.cos(theta), b * Math.sin(theta)];
    const {points} = sampleDrawing(input, i / 8).observations;
    point(points.P, position, 'elliptical position');
    point(subtract(points.Velocity, points.P),
      [-2 * Math.PI * Math.sin(theta) / 5, Math.PI * b * Math.cos(theta) / 5], 'half-second velocity tip');
  }
}

const ellipse = source('ellipse-velocity');
checkEllipse(ellipse, 1);
checkEllipse(edit(ellipse, 'animated-svg', [
  ['drag(2,0,-2,2,-1,1)', 'drag(2,0,-2,2,-1.5,1.5)'],
  ['ellipse(P,2,1)', 'ellipse(P,2,1.5)'],
  ['map(P,0,-1.2566370614359172,.3141592653589793,0)', 'map(P,0,-.8377580409572782,.4712388980384690,0)'],
]), 1.5);

// The sampled SVG must draw the same arrows exposed by the observations.
function checkRenderedVectors(input, phase, pairs) {
  const {svg, observations: {points}} = sampleDrawing(input, phase);
  const number = '(-?[0-9.]+)';
  const shaftAndHead = new RegExp(
    `<line x1="${number}" y1="${number}" x2="${number}" y2="${number}"[^>]*></line><polyline points="([^"]+)"`, 'g');
  const arrows = [...svg.matchAll(shaftAndHead)].map(([, x1, y1, x2, y2, head]) => ({
    from: [+x1, +y1],
    to: [+x2, +y2],
    tip: head.split(' ')[1].split(',').map(Number),
  }));
  assert.equal(arrows.length, pairs.length);
  const [firstFrom, firstTo] = pairs[0].map(id => points[id]);
  const scale = Math.hypot(...subtract(arrows[0].to, arrows[0].from))
    / Math.hypot(...subtract(firstTo, firstFrom));
  function screen(position) {
    const [dx, dy] = subtract(position, firstFrom);
    return [arrows[0].from[0] + scale * dx, arrows[0].from[1] - scale * dy];
  }
  for (const [index, [tail, tip]] of pairs.entries()) {
    point(arrows[index].from, screen(points[tail]), 'drawn arrow tail ' + tail);
    point(arrows[index].to, screen(points[tip]), 'drawn arrow tip ' + tip);
    point(arrows[index].tip, arrows[index].to, 'arrowhead at tip ' + tip);
  }
}

for (const phase of [0, .25, .5]) {
  checkRenderedVectors(forces, phase, [['O', 'F1'], ['O', 'F2'], ['O', 'Resultant']]);
  checkRenderedVectors(phasors, phase, [['O', 'A'], ['O', 'B'], ['O', 'Sum']]);
  checkRenderedVectors(circular, phase, [['P', 'Velocity'], ['P', 'Acceleration']]);
  checkRenderedVectors(ellipse, phase, [['P', 'Velocity']]);
}
checkRenderedVectors(mirror, 0, [['S', 'P'], ['P', 'R']]);

const durations = new Map([
  ['cycle-science-sine-tangent', 6],
  ['cycle-science-ellipse-velocity', 5],
  ['cycle-science-phasors', 4],
  ['cycle-science-circular-motion', 3],
]);
const catalog = JSON.parse(fs.readFileSync(path.join(studies, 'cycle-science.json'), 'utf8'));
const expectedFiles = [...fs.readdirSync(studies)].filter(name => /^cycle-science-.+\.dd$/.test(name)).sort();
assert.deepEqual(catalog.map(row => row.key + '.dd').sort(), expectedFiles);
assert.equal(new Set(catalog.map(row => row.key)).size, catalog.length);
for (const {key, title, group, description, mode} of catalog) {
  assert.ok(title && description && ['Calculus', 'Physics'].includes(group));
  assert.ok(['static-svg', 'interactive-svg', 'animated-svg'].includes(mode));
  const {artifact, manifest} = createRevision(source(key.replace(/^cycle-science-/, '')), {format: mode});
  assert.equal(manifest.artifact.format, mode);
  if (mode === 'animated-svg') {
    assert.match(artifact, new RegExp(`dur="${durations.get(key)}s"`));
    assert.doesNotMatch(artifact, /<script\b/i);
  }
}
console.log(`PASS ${catalog.length} science studies, equations, rendered arrows and source revisions (${sdkPath})`);
