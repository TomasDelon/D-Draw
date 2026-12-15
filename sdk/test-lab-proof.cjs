const assert = require('node:assert/strict');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const { generateDiagram, sampleDrawing } = require('./index.cjs');

const cases = [
  ['pythagorean', 'c² = a² + b²'],
  ['triangleArea', 'Triangle area = ½ × base × height']
];
const stages = [[0, 'setup'], [18, 'reveal'], [36, 'rigid'], [108, 'pause'], [126, 'conclusion']];
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} vs ${expected}`);
const body = svg => svg.match(/<g pointer-events="none">.*<\/g>(?=<\/g><\/svg>$)/s)[0];

for (const [kind, conclusion] of cases) {
  const source = `proof(${kind}).details()`;
  test(`${kind} preserves every edge and piece area through the entire sampled run`, () => {
    const initial = sampleDrawing(source, 0).observations;
    const final = sampleDrawing(source, 1).observations;
    assert.notDeepEqual(initial.pieces.map(p => p.vertices), final.pieces.map(p => p.vertices));
    for (let i = 0; i <= 144; i++) {
      const { observations: frame } = sampleDrawing(source, i / 144);
      assert.equal(frame.rigid, true);
      assert.equal(frame.loopCloses, false);
      for (const [j, piece] of frame.pieces.entries()) {
        piece.lengths.forEach((length, k) => close(length, initial.pieces[j].lengths[k]));
        close(piece.area, initial.pieces[j].area);
      }
    }
    const checks = final.endpointChecks;
    if (kind === 'pythagorean') {
      assert.deepEqual(checks, {
        initialPartition: true, finalPartition: true, residualSquares: true,
        equalResidualAreas: true, residualAreas: [25, 9, 16]
      });
    } else {
      assert.deepEqual(checks, {
        finalPartition: true, parallelogram: true, perpendicularAltitude: true,
        areaMatchesBaseHeight: true, areaDoubles: true, base: 5, height: 3,
        parallelogramArea: 15, triangleArea: 7.5
      });
    }
  });

  test(`${kind} direct stage seeks match sequential SVG frames and the final poster`, () => {
    const animated = generateDiagram(source+'.once()', { format: 'animated-svg' }).svg;
    assert.doesNotMatch(animated, /repeatCount="indefinite"/);
    const playback = [...animated.matchAll(/<g visibility="(?:visible|hidden)">(<g pointer-events="none">.*?<\/g>)(<(?:animate|set) [^>]+\/>)<\/g>/g)];
    assert.equal(playback.length, 145);
    for (const [i, stage] of [...stages].reverse()) {
      const sought = sampleDrawing(source, i / 144);
      assert.equal(sought.observations.stage, stage);
      assert.equal(body(sought.svg), playback[i][1]);
      if (i) {
        const previous = sampleDrawing(source, (i - 1) / 144);
        assert.notEqual(previous.observations.stage, stage);
        assert.equal(body(previous.svg), playback[i - 1][1]);
        assert.ok(playback[i][2].includes(String(+(i / 144).toFixed(8))));
      }
      assert.equal(sought.svg.includes(conclusion), stage === 'conclusion');
      const revealMark = kind === 'pythagorean' ? '>c²<' : 'stroke-dasharray="4 3"';
      assert.equal(sought.svg.includes(revealMark), stage !== 'setup');
      assert.doesNotMatch(sought.svg, /tabindex=|<script|visibility="hidden"/);
    }
    assert.equal(body(sampleDrawing(source, .25).svg), body(sampleDrawing(source, .125).svg));
    assert.equal(body(sampleDrawing(source, .75).svg), body(sampleDrawing(source, .8125).svg));
    const still = generateDiagram(source, { format: 'static-svg' }).svg;
    assert.equal(body(still), playback[144][1]);
    assert.match(playback[144][2], /<set .*begin="6s" fill="freeze"/);
    assert.ok(still.includes(conclusion));
    assert.doesNotMatch(still, /<animate|<set|<script/);
  });
}

test('proof rejects unknown constructions and unsupported arguments', () => {
  for (const source of ['proof()', 'proof(other)', 'proof(pythagorean, 3, 4)']) {
    assert.throws(() => sampleDrawing(source, 0), /Expected proof\(pythagorean\) or proof\(triangleArea\)/);
  }
});

test('interactive proof artwork has no pointer targets or editable handles', () => {
  for (const [kind] of cases) {
    const source = `proof(${kind}).details()`;
    const { svg } = generateDiagram(source, { format: 'interactive-svg' });
    const view = { getAttribute: () => 'proof' };
    const root = { querySelector: () => view, setAttribute() {} };
    const script = svg.match(/<script><!\[CDATA\[([\s\S]*?)\]\]><\/script>/)[1];
    runInNewContext(script, {
      document: { currentScript: { ownerSVGElement: root } },
      cancelAnimationFrame() {}
    });
    for (let i = 0; i <= 144; i++) {
      root.onkeydown({ key: i ? 'ArrowRight' : 'Home', preventDefault() {} });
      assert.match(view.innerHTML, /^<g pointer-events="none">/);
      assert.equal(root.mathDiagram.snapshot().handles.length, 0);
    }
  }
});
