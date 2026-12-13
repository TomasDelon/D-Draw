'use strict';

const assert = require('node:assert/strict');
const { parseData, dataRenderer } = require('./data-figure.cjs');

const histogram = `data()
histogram()
title("Reaction time")
x("Time", "ms", 180, 240)
bins(180, 200, 220, 240)
values(180, 190, 195, 205, 210, 220, 225, 230, null)`;

function sample(source) {
  const spec = parseData(source);
  assert.equal(spec.kind, 'data');
  const renderer = dataRenderer(JSON.parse(JSON.stringify(spec)), {});
  assert.equal(renderer.seconds, 0);
  assert.equal(renderer.moving, false);
  assert.deepEqual(renderer.render('static-svg'), renderer.sample(0));
  assert.throws(() => renderer.render('interactive'), /static-svg/);
  return renderer.sample(0);
}

const baseline = sample(histogram);
assert.deepEqual(baseline.observations.counts, [3, 2, 3]);
assert.equal(baseline.observations.missing, 1);
assert.deepEqual(sample(histogram.replace('205,', '240,')).observations.counts, [3, 1, 4]);
assert.match(baseline.svg, /Time \(ms\)/);
assert.throws(() => parseData(histogram.replace('205,', '"bad",')), /numeric/);

const paired = `data()
paired()
y("Pressure", "mmHg", 110, 135)
row("A", 122, 116)
row("B", 130, 131)
row("C", 125, null)
row("D", 118, 114)`;
assert.deepEqual(sample(paired).observations.differences, [-6, 1, null, -4]);
assert.match(sample(paired).svg, /C: missing after/);
assert.deepEqual(sample(paired.replace('125, null', '125, 120')).observations.differences, [-6, 1, -5, -4]);

const scatter = `data()
scatter()
x("Time", "s", 0, 4)
y("Distance", "m", 0, 12)
fit("least-squares")
row(0, 1)
row(1, 3)
row(2, 5)
row(3, 7)
row(4, 9)`;
const originalFit = sample(scatter).observations;
assert.equal(originalFit.fit.intercept, 1);
assert.equal(originalFit.fit.slope, 2);
assert.deepEqual(originalFit.residuals, [0, 0, 0, 0, 0]);
const editedFit = sample(scatter.replace('4, 9', '4, 10')).observations;
assert.ok(Math.abs(editedFit.fit.intercept - 0.8) < 1e-10);
assert.ok(Math.abs(editedFit.fit.slope - 2.2) < 1e-10);
assert.ok(Math.abs(editedFit.residuals.reduce((sum, value) => sum + value, 0)) < 1e-10);

const box = `data()
box()
x("Temperature", "°C", 10, 30)
row("A", 12, 14, 17, 19, 22)
row("B", 15, 17, 18, 21, 24)`;
assert.deepEqual(sample(box).observations.iqrs, [5, 4]);
assert.throws(() => parseData(box.replace('17, 18, 21', '17, 22, 21')), /ordered/);

const dots = `data()
dots()
x("Length", "cm", 0, 10)
values(2, 3, 3, 5, 7)`;
assert.equal(sample(dots).observations.mean, 4);
assert.equal(sample(dots).observations.median, 3);
assert.equal(sample(dots.replace('7)', '3)')).observations.mean, 3.2);

const cdf = `data()
cdf()
x("Response", "s", 0, 6)
values(1, 2, 2, 4, 5)`;
assert.deepEqual(sample(cdf).observations.steps, [[1, 0.2], [2, 0.6], [4, 0.8], [5, 1]]);

const sweep = dataRenderer(parseData(cdf + '\nsweep(3, 1)'), {});
assert.equal(sweep.seconds, 4);
assert.equal(sweep.moving, true);
assert.equal(sweep.sample(0.24999).observations.probe.probability, 0.2);
assert.deepEqual(sweep.sample(0.25).observations.probe, { x: 2, probability: 0.6 });
assert.deepEqual(sweep.sample(0.9).observations.probe, { x: 6, probability: 1 });
const animation = sweep.render('animated-svg').svg;
assert.match(animation, /attributeName="cy" calcMode="discrete"/);
assert.match(animation, /attributeName="cx" values="96;604;604" keyTimes="0;0.75;1"/);
assert.doesNotMatch(sweep.render('static-svg', 0.25).svg, /<animate/);
assert.throws(() => sweep.sample(-1), /phase/);
assert.throws(() => parseData(cdf.replace('1, 2, 2, 4, 5', 'null')), /numeric/);
assert.throws(() => parseData(paired.replace('"C"', '"A"')), /unique/);
assert.throws(() => parseData(scatter.replaceAll(/row\(\d+,/g, 'row(0,')), /distinct/);
assert.throws(() => parseData(histogram.replace('205,', '179,')), /outside/);
assert.throws(() => parseData(histogram + '\n' + ' '.repeat(8192)), /8192/);
assert.throws(() => parseData(histogram + '\nvalues(1)'), /duplicate/);
assert.match(sample(histogram.replace('Reaction time', '&<plot>')).svg, /&amp;&lt;plot&gt;/);

const compact = sample('data();scatter();title("A; B");x("x","",0,5);y("y","",0,9);row(1,3);row(2,5);row(3,4);row(4,8)');
assert.match(compact.svg, /A; B/);
assert.doesNotMatch(compact.svg, /[xy] \(\)/);
assert.throws(() => parseData(histogram.replace('"ms"', 'null')), /unit/);
