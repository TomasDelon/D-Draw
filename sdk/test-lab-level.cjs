const assert = require('node:assert/strict');
const level = require('./lab-level.cjs');
const api = require('./lab-api.cjs')('dark');
const near = (actual, expected, tolerance = 1e-8) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} ≈ ${expected}`);

for (const [d, area] of [[0, Math.PI], [1, 2 * Math.PI / 3 - Math.sqrt(3) / 2], [2, 0], [3, 0]]) {
  const view = level(`region(lens,1,${d})`, api).frame(0, {});
  near(view.observations.area, area);
  assert.equal(view.observations.contact, d === 2 ? 'tangent' : d > 2 ? 'disjoint' : 'overlap');
}

{
  const area = level('region(between,x,0,-1,1,-2,2,2,2)', api);
  const initial = area.frame(0, {}).observations;
  near(initial.signedArea, 0);
  near(initial.area, 1);
  const moved = area.frame(.5, {}).observations;
  near(moved.signedArea, 1.5);
  near(moved.area, 2.5);
  const gap = level('region(between,sqrt(x^2-0.25),0,-1,1,-1,1,1)', api).frame(0, {});
  assert.equal(gap.observations.intervals, 2);
  assert.ok(gap.observations.undefinedIntervals > 0);
  const ring = level('region(annulus,2,1)', api).frame(0, {});
  near(ring.observations.area, 3 * Math.PI);
  assert.match(ring.svg, /fill-rule="evenodd"/);
}

{
  const c = level('implicit(x^2+y^2,1,1.5)', api).frame(0, {}).observations;
  assert.equal(c.closedComponents, 1);
  assert.equal(c.openComponents, 0);
  assert.ok(c.residual < 1e-6);
  for (const [x, y] of c.samples) near(Math.hypot(x, y), 1, 1e-6);

  const crossing = level('implicit(x*y,0,1.5,0.2)', api);
  const critical = crossing.frame(0, {}).observations;
  assert.ok(critical.unresolvedCells > 0);
  assert.equal(critical.closedComponents, 0);
  for (const [x, y] of critical.samples) near(x * y, 0, 1e-6);
  const hyperbola = crossing.frame(.5, {}).observations;
  assert.equal(hyperbola.openComponents, 2);
  assert.equal(hyperbola.closedComponents, 0);

  const cassini = level('implicit(((x-1)^2+y^2)*((x+1)^2+y^2),0.49,2,1.69)', api);
  const split = cassini.frame(0, {}).observations;
  const merged = cassini.frame(.5, {}).observations;
  assert.equal(split.closedComponents, 2);
  assert.equal(merged.closedComponents, 1);
  for (const [observations, k] of [[split, .49], [merged, 1.69]]) {
    for (const [x, y] of observations.samples) near((x*x + y*y + 1)**2 - 4*x*x, k, 1e-6);
  }
  assert.deepEqual(cassini.frame(1, {}), cassini.frame(0, {}));
}

{
  const sphere = level('level3(x^2+y^2+z^2,1,1.3,0.6,0.95)', api);
  const plane = sphere.frame(0, {});
  assert.equal(plane.observations.closedComponents, 1);
  assert.equal(plane.observations.openComponents, 0);
  assert.equal(plane.observations.retained, false);
  for (const [x, y] of plane.observations.samples) near(Math.hypot(x, y), .8, 1e-6);
  assert.ok(plane.observations.refinementDrift < .01);
  assert.ok(plane.svg.length < 60_000);

  const dragStart = { x: 360, y: 170, t: 0, state: {}, shift: true };
  const orbitState = sphere.drag(410, 200, {}, 0, dragStart);
  const rotated = sphere.frame(0, orbitState);
  assert.notEqual(rotated.svg, plane.svg);
  assert.deepEqual(rotated.observations, plane.observations);

  const torus = level('level3((sqrt(x^2+y^2)-1)^2+z^2,0.25,1.7,0.3)', api).frame(0, {}).observations;
  assert.equal(torus.closedComponents, 2);
  for (const [x, y] of torus.samples) {
    const r = Math.hypot(x, y);
    near(r, r < 1 ? .6 : 1.4, 1e-6);
  }

  const quartic = level('level3(x^4+y^4+z^4,1,1.25,0.5,0.9)', api).frame(0, {}).observations;
  assert.equal(quartic.closedComponents, 1);
  for (const [x, y] of quartic.samples) near(x**4 + y**4 + .5**4, 1, 1e-6);

  const uncertain = level('level3(x^2+y^2+sqrt(1-z^2),1.25,1.2,0,1.1)', api);
  const fallback = uncertain.frame(.5, {}).observations;
  assert.equal(fallback.retained, true);
  assert.ok(fallback.requestedUnresolvedCells > 0);
  assert.equal(fallback.requestedHeight, 1.1);
  assert.ok(Math.abs(fallback.height) <= 1);
}

{
  const pole = level('region(between,1/(x-.0123),0,-1,1,-1,1,1)', api).frame(0, {}).observations;
  assert.equal(pole.intervals, 2);
  assert.equal(pole.undefinedIntervals, 1);
  const hole = level('region(between,.1*(x*x-.0246*x+.00015129)/(x*x-.0246*x+.00015129),0,-1,1,-1,1,1)', api).frame(0, {}).observations;
  assert.equal(hole.intervals, 2);
  assert.equal(hole.undefinedIntervals, 1);
  near(hole.signedArea, .2, .001);
  near(hole.area, .2, .001);
}

{
  const open = level('implicit(y-x,0,1.3)', api).frame(0, {}).observations;
  assert.equal(open.closedComponents, 0);
  assert.equal(open.openComponents, 1);
  assert.ok(open.samples.every(([x, y]) => Math.abs(x - y) < 1e-8));
  const expensive = level('implicit(sin(32*x)*cos(32*y),0.17,1)', api).frame(0, {}).observations;
  assert.equal(expensive.budgetExhausted, true);
  assert.equal(expensive.topologyUncertain, true);

  const integral = level('region(between,x,0,-1,1,-2,2,2,hide)', api);
  const state = integral.drag(360, 293, {}, 0, { x: 297.5, y: 293, state: {}, t: 0 });
  const result = integral.frame(0, state);
  near(result.observations.signedArea, .5);
  assert.doesNotMatch(result.svg, /Signed integral/);
}

{
  const shifted = level('implicit((x-.013)*(y+.027),0,1.5)', api).frame(0, {}).observations;
  assert.ok(shifted.unresolvedCells > 0);
  assert.equal(shifted.closedComponents, 0);
  assert.equal(shifted.openComponents, 4);
}

{
 const sdk=require('./index.cjs')
 const lens='region(lens,1,0,2.5,intersections)'
 const at=sdk.compileSampler(lens)
 for(let i=0;i<=144;i++){
  const {observations:{separation:d,intersections:p}}=at(i/144)
  assert.equal(p.length,d>0&&d<2?2:0)
  for(const [x,y] of p)for(const sign of [-1,1])assert.ok(Math.abs(Math.hypot(x+sign*d/2,y)-1)<1e-8)
 }
 const tangent=sdk.sampleDrawing('region(lens,1,2,intersections)',0)
 assert.deepEqual(tangent.observations.intersections,[[0,0]])
 const contour='implicit(x^2+y^2,1,2,2,pin(-1,0,F₁),pin(1,0,F₂)).details()'
 assert.match(sdk.sampleDrawing(contour,0).svg,/F₁/)
 for(const src of [lens,contour])sdk.rebuildRevision(sdk.createRevision(src,{format:'interactive-svg'}).manifest)
}
