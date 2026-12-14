'use strict';

const assert = require('node:assert/strict');
const local = require('./lab-local.cjs');
const api = require('./lab-api.cjs')('dark');

const near = (actual, expected, tolerance = 1e-6) => {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} ≉ ${expected}`);
};
const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const vectorNear = (actual, expected) => actual.forEach((value, i) => near(value, expected[i]));

const helix = local('frenet(2*cos(t),2*sin(t),t,0,2*pi,0)', api);
const { point, tangent, normal, binormal, curvature, circleCenter, circleRadius } = helix.frame(0, {}).observations;
vectorNear(point, [2, 0, 0]);
vectorNear(tangent, [0, 2 / Math.sqrt(5), 1 / Math.sqrt(5)]);
vectorNear(normal, [-1, 0, 0]);
vectorNear(binormal, [0, -1 / Math.sqrt(5), 2 / Math.sqrt(5)]);
for (const vector of [tangent, normal, binormal]) near(dot(vector, vector), 1);
for (const pair of [[tangent, normal], [tangent, binormal], [normal, binormal]]) near(dot(...pair), 0);
near(curvature, 2 / 5);
near(circleRadius, 5 / 2);
const radiusVector = point.map((value, i) => value - circleCenter[i]);
near(dot(radiusVector, radiusVector), circleRadius ** 2);
near(dot(radiusVector, tangent), 0);
assert.deepEqual(helix.frame(1, {}), helix.frame(0, {}));

const cusp = local('frenet(t^3,t^4,0,-1,1,0)', api);
assert.equal(cusp.frame(0, {}).observations.tangent, null);
assert.match(cusp.frame(0, {}).observations.diagnostic, /Stationary/);
const straight = local('frenet(t,0,0,-1,1,0)', api);
assert.equal(straight.frame(0, {}).observations.curvature, 0);
assert.equal(straight.frame(0, {}).observations.normal, null);
assert.deepEqual(straight.frame(0, {}).observations.tangent, [1, 0, 0]);
const regular = cusp.frame(0, { parameter: 0.4 }).observations;
assert.ok(dot(regular.normal, cusp.frame(0, { parameter: 0.401 }).observations.normal) > 0.999);

const saddle = local('tangentPlane((x^2-y^2)/2,-2,2,-2,2,1,1,45)', api);
const saddleStill = saddle.frame(0, {});
const saddleData = saddleStill.observations;
vectorNear(saddleData.point, [1, 1, 0]);
vectorNear(saddleData.gradient, [1, -1]);
vectorNear(saddleData.partialU, [1, 0, 1]);
vectorNear(saddleData.partialV, [0, 1, -1]);
vectorNear(saddleData.normal, [-1, 1, 1].map(value => value / Math.sqrt(3)));
near(saddleData.directionalSlope, 0);
vectorNear(saddleData.steepestDirection, [Math.SQRT1_2, -Math.SQRT1_2]);
assert.deepEqual(saddleStill, saddle.frame(1, {}));
assert.doesNotMatch(saddleStill.svg, /Level curve|Vertical section/);
const detail = saddle.frame(0, { stage: 2 });
assert.match(detail.svg, /Level curve/);
assert.match(detail.svg, /Vertical section/);
assert.deepEqual(saddle.frame(0, { u: 0, v: 0 }).observations.gradient, [0, 0]);
assert.equal(saddle.frame(0, { u: 0, v: 0 }).observations.steepestDirection, null);

const waveFormula = (x, y) => Math.sin(x) * Math.cos(y) + 0.15 * x;
const wave = local('tangentPlane(sin(x)*cos(y)+.15*x,-2,2,-1.6,1.6,2,.4,125,2)', api);
const waveFrame = wave.frame(0, {}).observations;
assert.deepEqual(waveFrame.domain, { u: [-2, 2], v: [-1.6, 1.6] });
assert.deepEqual(waveFrame.boundary, ['uMax']);
assert.equal(waveFrame.sectionSides, 'forward');
const checkStep = 1e-5;
const [dx, dy] = waveFrame.direction;
near(waveFrame.directionalSlope,
  (waveFormula(2 + checkStep * dx, .4 + checkStep * dy) - waveFormula(2, .4)) / checkStep, 1e-5);

const folded = local('tangentPlane(x^2,y,x*y,-1,1,-1,1,0,0,30,2)', api);
const foldedFrame = folded.frame(0, {});
assert.equal(foldedFrame.observations.normal, null);
assert.equal(foldedFrame.observations.directionalSlope, null);
assert.match(foldedFrame.observations.diagnostic, /Rank loss/);
assert.match(foldedFrame.svg, /<path/);

const switchGuide = helix.advance({});
assert.doesNotMatch(helix.frame(0, switchGuide).svg, /Osculating circle/);
const stage = saddle.advance(saddle.advance({},0),0);
assert.equal(saddle.frame(0, stage).observations.stage, 2);
const domainDrag = saddle.drag(522, 157, stage, 0, { x: 617, y: 80, state: stage, t: 0 });
assert.deepEqual(saddle.frame(0, domainDrag).observations.boundary, ['uMin', 'vMin']);
const orbitState = saddle.drag(275, 211, {}, 0, { x: 224, y: 173, state: {}, t: 0, shift: true });
assert.deepEqual(saddle.frame(0, orbitState).observations, saddleStill.observations);
assert.notEqual(saddle.frame(0, orbitState).svg, saddleStill.svg);
const turned = saddle.drag(640, 73, stage, 0,
  { x: 624.38, y: 54.62, state: stage, t: 0 });
near(saddle.frame(0, turned).observations.directionalSlope, 1);
const corner = wave.frame(0, { u: 2, v: 1.6, angle: -Math.PI / 4 }).observations;
assert.equal(corner.sectionSides, 'none');
assert.equal(corner.directionalSlope, null);
assert.match(corner.diagnostic, /leaves the domain/);

const { readStudy } = require('./studies.cjs');
const { generateDiagram } = require('./index.cjs');
const study = readStudy('cycle-local-saddle');
const still = generateDiagram(study, { format: 'static-svg' });
assert.doesNotMatch(still.svg, /<text|<script/);
const animation = generateDiagram(study, { format: 'animated-svg' });
assert.doesNotMatch(animation.svg, /<text/);
assert.match(animation.svg, /<animate /);
assert.doesNotMatch(animation.svg, /<script/);
