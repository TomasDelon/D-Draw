const assert = require('node:assert/strict');
const { test } = require('node:test');
const vm = require('node:vm');
const {
  sampleDrawing, createRevision, reviseRevision, shareRevision, recoverRevision, rebuildRevision
} = require('./index.cjs');

const near = (actual, expected, tolerance = 1e-7) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected} (±${tolerance})`);
const observe = (source, phase) => sampleDrawing(source, phase).observations;

test('rolling without slip puts the tracer on the rim and spaces cusps one circumference apart', () => {
  for (const radius of [1, 2.5]) {
    const source = `locus(cycloid,${radius},3)`;
    for (const phase of [0, .13, 1 / 3, .48, 2 / 3, .9, 1]) {
      const o = observe(source, phase);
      assert.equal(o.kind, 'point-locus');
      assert.equal(o.loopCloses, false);
      near(o.center[0], radius * o.angle);
      near(o.contact[0], o.center[0]);
      near(o.contact[1], 0);
      near(Math.hypot(o.tracer[0] - o.center[0], o.tracer[1] - o.center[1]), radius);
      near(o.tracer[0], radius * (o.angle - Math.sin(o.angle)));
      near(o.tracer[1], radius * (1 - Math.cos(o.angle)));
      near(o.cuspSpacing, 2 * Math.PI * radius);
      assert.equal(o.samples, 97);
    }
    const cuspPositions = [0, 1 / 3, 2 / 3, 1].map(phase => observe(source, phase).tracer);
    cuspPositions.forEach(([x, y], i) => {
      near(y, 0);
      if (i) near(x - cuspPositions[i - 1][0], 2 * Math.PI * radius);
    });
  }
});

test('the line envelope agrees with a parabola and supports vertical tangent lines', () => {
  for (const [source, scale, vertical] of [
    ['envelope(-2*t,1,t^2)', 1, false],
    ['envelope(-4*t,1,2*t^2)', 2, false],
    ['envelope(1,-2*t,t^2)', 1, true],
    ['envelope(-2*t*exp(t),exp(t),t^2*exp(t))', 1, false]
  ]) {
    for (const phase of [0, .13, .5, .82, 1]) {
      const o = observe(source, phase);
      const t = 4 * phase - 2;
      const [x, y] = o.contact;
      const [a, b, c] = o.line;
      assert.equal(o.kind, 'line-envelope');
      assert.equal(o.branches, 1);
      near(o.parameter, t);
      near(vertical ? y : x, t);
      near(vertical ? x : y, scale * t ** 2);
      near(a * x + b * y + c, 0);
      near(vertical ? a * 2 * t + b : a + b * 2 * scale * t, 0);
    }
  }
});

test('adaptive traces resolve a cusp and keep separate paths across a pole', () => {
  const cusp = 'envelope(-1.5*t,1,.5*t^3)';
  for (const phase of [.397, .5, .603]) {
    const t = phase * 4 - 2;
    const o = observe(cusp, phase);
    near(o.contact[0], t ** 2);
    near(o.contact[1], t ** 3);
    assert.equal(o.branches, 1);
    assert.ok(o.samples > 97 && o.samples <= 1537);
  }
  const split = 'envelope(-2*t,1,t^2+.001/(t-.125))';
  assert.equal(observe(split, .5).branches, 2);
  assert.equal(observe(split, (2 + .125) / 4).contact, null);
  const { svg } = sampleDrawing(split, .5);
  const distinctPaths = [...svg.matchAll(/<path d="(M[^"]+)" fill="none" stroke="[^"]+" stroke-width="2"\/>/g)];
  assert.equal(distinctPaths.length, 2);
  assert.equal(observe('envelope(1,0,t)', .5).branches, 0);
  assert.equal(observe('envelope(1,0,t)', .5).contact, null);
  assert.equal(observe('envelope(0,0,t)', .5).line, null);
  assert.throws(() => observe('locus(cycloid,1,1.5)', 0), /integer/);
  assert.throws(() => observe('envelope(1,0,t,2,1)', 0), /interval/);
});

test('both factories run in portable SVG and rebuild with edited sources', () => {
  for (const [source, changed] of [
    ['locus(cycloid,1,2).details()', 'locus(cycloid,2,3).details()'],
    ['envelope(-2*t,1,t^2).details()', 'envelope(1,-2*t,t^2).details()']
  ]) {
    for (const format of ['static-svg', 'interactive-svg', 'animated-svg']) {
      const initial = createRevision(source, { format, theme: 'dark' });
      const edited = reviseRevision(initial.manifest, [{ op: 'replace', path: '/input', value: changed }]);
      assert.equal(edited.manifest.parentRevisionId, initial.manifest.revisionId);
      assert.notEqual(edited.artifact, initial.artifact);
      assert.deepEqual(rebuildRevision(edited.manifest), edited);
      assert.deepEqual(recoverRevision(shareRevision(edited.manifest, edited.artifact)), edited);
      if (format === 'animated-svg') assert.match(edited.artifact, /<animate/);
      if (format !== 'interactive-svg') {
        assert.doesNotMatch(edited.artifact, /<script/);
        continue;
      }
      const root = { querySelector: () => ({ getAttribute: () => source.split('(')[0] }) };
      const program = edited.artifact.match(/<script><!\[CDATA\[([\s\S]+?)\]\]><\/script>/)[1]
        .replaceAll(']]]]><![CDATA[>', ']]>');
      vm.runInNewContext(program, { document: { currentScript: { ownerSVGElement: root } } });
      assert.deepEqual(JSON.parse(JSON.stringify(root.mathDiagram.snapshot().observations)),
        JSON.parse(JSON.stringify(observe(changed, 0))));
    }
  }
});
