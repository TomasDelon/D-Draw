'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const vm = require('node:vm');
const definitions = require('./definitions.cjs');

const { createDefinition } = definitions;
const inputs = (min, max, length) =>
  Array.from({ length }, (_, i) => min + (max - min) * i / (length - 1));

test('each definition exposes a standalone source and matching interactive SVG', () => {
  assert.equal(definitions.length, 5);
  for (const { title, source, svg } of definitions) {
    assert.equal(vm.runInNewContext(source), svg, title);
    assert.match(svg, /<script><!\[CDATA\[/);
    assert.match(svg, /role="slider"/);
    assert.match(svg, /data-mml-node="math"/);
    assert.doesNotMatch(svg, /<text\b|@font-face|<tspan/);
    assert.doesNotMatch(svg, /aria-label="∃/);
  }
});

test('the sequence witness works at reciprocal boundaries and for the unbounded tail', () => {
  const d = createDefinition('sequence');
  for (const eps of [...inputs(.01, 3, 151), ...[2, 4, 8, 16, 32, 64].map(k => 1 / k)]) {
    const n0 = d.witness({ eps });
    assert.ok(1 / n0 < eps);
    if (n0 > 1) assert.ok(1 / (n0 - 1) >= eps);
    for (const n of [n0, n0 + 1, n0 + 50000]) assert.ok(Math.abs(d.f(n) - d.target) < eps);
  }
});

test('the limit and point-continuity witnesses control the open input interval', () => {
  for (const kind of ['limit', 'continuity']) {
    const d = createDefinition(kind);
    for (const eps of inputs(.001, 3, 67)) {
      const delta = d.witness({ eps });
      for (const x of inputs(d.xmin, d.xmax, 127)) {
        const distance = Math.abs(x - d.center);
        if (kind === 'limit' && distance === 0) continue;
        if (distance + 1e-12 < delta) assert.ok(Math.abs(d.f(x) - d.target) < eps);
      }
    }
  }
});

test('the uniform witness stays fixed across anchors and works on sampled pairs', () => {
  const d = createDefinition('uniform');
  const samples = inputs(d.xmin, d.xmax, 69);
  for (const eps of inputs(.02, 2.7, 37)) {
    const delta = d.witness({ eps });
    for (const x of samples) {
      for (const y of samples) {
        assert.equal(d.witness({ eps, x, y }), delta);
        if (Math.abs(x - y) + 1e-12 < delta) assert.ok(Math.abs(d.f(x) - d.f(y)) < eps);
      }
    }
  }
});

test('the Lipschitz witness is pair-independent and permits equality', () => {
  const d = createDefinition('lipschitz');
  const k = d.witness({});
  const samples = inputs(d.xmin, d.xmax, 83);
  for (const x of samples) {
    for (const y of samples) {
      assert.equal(d.witness({ x, y }), k);
      assert.ok(Math.abs(d.f(x) - d.f(y)) <= k * Math.abs(x - y) + 1e-12);
    }
  }
  assert.ok(Math.abs((d.f(2) - d.f(1)) - k * (2 - 1)) < 1e-12);
});

test('both conventions preserve the same witness and puncture at the limit', () => {
  const versions=['fr','us'].map(key=>definitions.definitions(key)[1])
  const [fr,us]=versions.map(r=>r.svg.split('<script')[0].split('<g data-interval=')[1].split('</g>')[0])
  assert.match(fr,/#mj-rb.*#mj-lb/)
  assert.match(us,/#mj-lp.*#mj-rp/)
  for(const sample of [fr,us]){
    const delta=Number(sample.match(/data-witness="([^"]+)"/)[1])
    assert.ok(Math.abs((1+delta)**2-1.85)<1e-12)
    assert.ok(1-(1-delta)**2<.85)
    assert.match(sample,/<circle [^>]+fill="#101010"/)
  }
  assert.throws(()=>definitions.definitions('other'),RangeError)
})

test('the tolerance span is symmetric and the input interval sits on the horizontal axis', () => {
  for(const {svg} of definitions.slice(0,4)){
    const drawing=svg.split('<g data-definition-content="">')[1].split('<script')[0]
    const positions=[...drawing.split('<g data-interval')[0].matchAll(/href="#mj-(?:L|fx|fc)(?:plus|minus)?" color="[^"]+" transform="translate\([^ ]+ ([^)]+)\)/g)].map(m=>Number(m[1]))
    assert.equal(positions.length,3)
    const [upper,middle,lower]=positions
    assert.ok(upper<middle&&middle<lower)
    assert.ok(Math.abs((upper+lower)/2-middle)<1e-8)
    const axis=drawing.match(/M82 ([^L]+)L355 /)[1]
    assert.equal(drawing.match(/data-interval="fr"[^>]*><path d="M[^ ]+ ([^L]+)L/)[1],axis)
  }
})

test('only draggable points have rings and the tolerance has two resize targets', () => {
  for(const entry of definitions){
    const poster=entry.svg.split('<script>')[0]
    assert.doesNotMatch(poster,/>0<|data-tex="[^"]*>0"/)
    const points=poster.match(/<g class="point-grip"[^>]+>.*?<\/g>/g)
    assert.ok(points?.length)
    for(const point of points)assert.match(point,/data-ring=/)
    if(entry.title==='Lipschitz continuity')continue
    const tolerance=poster.match(/<g class="interval-grip"[^>]+>(.*?)<\/g>/s)[1]
    assert.doesNotMatch(tolerance,/<circle/)
    assert.match(tolerance,/data-edge="upper"/)
    assert.match(tolerance,/data-edge="lower"/)
  }
})

test('independent variables are on the input axis and the graphic omits logical prose',()=>{
  for(const {svg} of definitions){
    const poster=svg.split('<script>')[0]
    assert.doesNotMatch(poster,/\\forall|\\exists/)
    const axis=Number(poster.match(/M82 ([^L]+)L355 /)[1])
    assert.match(poster,/data-bind="[xyn]"/)
    for(const [,key,cy] of poster.matchAll(/data-bind="([xyn])"[^>]*><circle cx="[^"]+" cy="([^"]+)"/g)){
      assert.equal(Number(cy),axis,key)
    }
    assert.match(poster,/data-locked=/)
  }
  for(const {svg} of definitions.slice(1,3)){
    const drawing=svg.split('<script>')[0]
    assert.match(drawing,/href="#mj-cLo".*href="#mj-cHi"/)
    assert.match(svg,/data-tex="c-\\delta"/)
    assert.match(svg,/data-tex="c\+\\delta"/)
  }
})

test('each input has a MathJax image and limit neighborhoods use cursive ell',()=>{
  const images=[['un'],['fx'],['fx'],['fx','fy'],['fx','fy']]
  for(const [i,{svg}] of definitions.entries()){
    const drawing=svg.split('<g data-definition-content="">')[1].split('<script')[0]
    for(const id of images[i])assert.equal(drawing.split('href="#mj-'+id+'"').length,2,id)
    if(i<2){
      for(const suffix of ['','+\\varepsilon','-\\varepsilon']){
        assert.ok(svg.includes('data-tex="\\ell'+suffix+'"'))
      }
    }
  }
})

test('limit and continuity endpoints sit under their brackets on the center label row',()=>{
  for(const {svg} of definitions.slice(1,3)){
    const drawing=svg.split('<script>')[0]
    const positions=new Map([...drawing.matchAll(/href="#mj-(\w+)" color="[^"]+" transform="translate\(([^ ]+) ([^)]+)\)/g)].map(([,id,x,y])=>[id,[Number(x),Number(y)]]))
    const axis=Number(drawing.match(/M82 ([^L]+)L355 /)[1])
    const baseline=positions.get('c')[1]
    assert.ok(baseline-axis<=19)
    for(const [id,cap] of [['cLo','rb'],['cHi','lb']]){
      assert.deepEqual(positions.get(id),[positions.get(cap)[0],baseline])
    }
  }
})
