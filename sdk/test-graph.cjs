const assert = require('node:assert/strict');
const test = require('node:test');
const {parseGraph, graphRenderer} = require('./graph.cjs');
const {resolveProfile} = require('./profiles.cjs');

const parity = `graph(); layout(compact); layer(E); layer(O); initial(E); final(E)
E->E("0"); O->O("0"); E->O("1"); O->E("1")`;

test('a compact parity machine has stable state centers when extended', () => {
  const spec = parseGraph(parity);
  assert.equal(spec.kind, 'graph');
  assert.deepEqual(JSON.parse(JSON.stringify(spec)), spec);
  const renderer = graphRenderer(spec, resolveProfile().palette.light);
  assert.equal(renderer.seconds, 0);
  assert.equal(renderer.moving, false);
  const frame = renderer.render('static-svg');
  assert.deepEqual(renderer.sample(.5), frame);
  assert.match(frame.svg, /viewBox="0 0 520 300"/);
  assert.throws(() => renderer.render('animated-svg'), /static-svg/);
  const {nodes, edges} = frame.observations;
  assert.equal(nodes.find(node => node.initial).id, 'E');
  assert.deepEqual(nodes.filter(node => node.final).map(node => node.id), ['E']);
  assert.ok((nodes[1].at[0] - nodes[0].at[0]) / 44 > 2.8);
  assert.ok((nodes[1].at[0] - nodes[0].at[0]) / 44 < 4);
  const path = id => new RegExp('id="graph-edge-'+id+'"[^>]*><path d="([^"]+)"').exec(frame.svg)[1];
  const controlY = id => Number(/Q[-\d.]+ ([-\d.]+)/.exec(path(id))[1]);
  assert.ok(controlY('E-O') < nodes[0].at[1] && controlY('O-E') > nodes[0].at[1]);
  const firstLoopApex = Number(/C[-\d.]+ [-\d.]+ [-\d.]+ [-\d.]+ [-\d.]+ ([-\d.]+)/.exec(path('E-E'))[1]);
  assert.ok(nodes[0].at[1]-22-firstLoopApex < 1.5*44);
  for (let length = 0; length <= 5; length++) {
    for (let word = 0; word < 2 ** length; word++) {
      let state = 'E';
      for (let bit = 0; bit < length; bit++) {
        state = edges.find(edge => edge.from === state && edge.label === String(word >> bit & 1)).to;
      }
      assert.equal(state === 'E', word.toString(2).replaceAll('0', '').length % 2 === 0);
    }
  }
  const extended = parseGraph(parity + '; layer(S); E->S("X"); O->S("X"); S->S("0,1,X")');
  const next = graphRenderer(extended, resolveProfile().palette.light).sample(0).observations;
  assert.deepEqual(next.nodes.slice(0, 2), nodes);
  assert.deepEqual(next.edges.slice(0, 4), edges);
  for (const word of ['X', '1X1', '0X00']) {
    let state = 'E';
    for (const symbol of word) {
      state = next.edges.find(edge => edge.from === state && edge.label.split(',').includes(symbol)).to;
    }
    assert.equal(state, 'S');
  }
});

test('adding a styled bypass preserves the existing topology and clears the middle node', () => {
  const palette = resolveProfile().palette.dark;
  const source = `graph(); id(causal); title("Cause & effect"); layer(A); layer(M); layer(Y)
node(M,"Soil moisture",secondary); A->M; M->Y`;
  const before = graphRenderer(parseGraph(source),palette).sample(0);
  const after = graphRenderer(parseGraph(source+'; direct:A->Y("direct",warning,dashed)'),palette).sample(0);
  assert.deepEqual(after.observations.nodes,before.observations.nodes);
  assert.deepEqual(after.observations.edges.slice(0,-1),before.observations.edges);
  assert.deepEqual(after.observations.edges.map(({from,to}) => [from,to]),[['A','M'],['M','Y'],['A','Y']]);
  assert.match(after.svg,/<title>Cause &amp; effect<\/title>/);
  const direct = /id="causal-edge-direct"[^>]*><path d="M([^"]+) Q([-\d.]+ [-\d.]+) ([-\d.]+ [-\d.]+)"[^>]*stroke-dasharray="6 4"/.exec(after.svg);
  assert.ok(direct);
  const [,start,control,end] = direct.map(v => v.split(' ').map(Number));
  const [x,y] = after.observations.nodes.find(node => node.id === 'M').at;
  for (let i=0; i<=100; i++) {
    const t = i/100;
    const px = (1-t)**2*start[0]+2*(1-t)*t*control[0]+t*t*end[0];
    const py = (1-t)**2*start[1]+2*(1-t)*t*control[1]+t*t*end[1];
    assert.ok(Math.abs(px-x) > 61 || Math.abs(py-y) > 16);
  }
  assert.ok(after.svg.includes(palette.warning));
});

test('named parallel transitions keep their identities when a label changes', () => {
  const source = `graph(); id(feedback); layer(C); layer(P); layer(S)
node(C,"Controller"); node(P,"Plant"); node(S,"Sensor")
drive:C->P("throttle",secondary); brake:C->P("brake",warning)
P->S; S->C("",primary,solid,58)`;
  const palette = resolveProfile().palette.light;
  const original = graphRenderer(parseGraph(source),palette).sample(0);
  const edited = graphRenderer(parseGraph(source.replace('"brake"','"regenerative braking"')),palette).sample(0);
  assert.deepEqual(edited.observations.edges.map(({id,from,to}) => [id,from,to]),[
    ['drive','C','P'],['brake','C','P'],['P-S','P','S'],['S-C','S','C']
  ]);
  assert.equal(edited.observations.edges[1].label,'regenerative braking');
  const path = id => new RegExp('id="feedback-edge-'+id+'"[^>]*><path d="([^"]+)"').exec(original.svg)[1];
  assert.notEqual(path('drive'),path('brake'));
  assert.match(edited.svg, /id="feedback-label-brake"[^>]*>regenerative braking<\/text>/);
});

test('weighted paths remain undirected and respond to a weight edit', () => {
  const {readFileSync} = require('node:fs');
  const source = readFileSync(require.resolve('./examples/studies/cycle-graph-observatory.dd'),'utf8');
  const palette = resolveProfile().palette.light;
  const initial = graphRenderer(parseGraph(source),palette).sample(0);
  const updated = graphRenderer(parseGraph(source.replace('P--M("1",secondary)','P--M("8")')),palette).sample(0);
  function routes({edges}, from, seen = new Set()) {
    if (from === 'O') return [[0,'O']];
    const visited = new Set([...seen,from]);
    return edges.flatMap(({from:a,to:b,label}) => {
      const next = a === from ? b : b === from ? a : null;
      if (next === null || visited.has(next)) return [];
      return routes({edges},next,visited).map(([weight,path]) => [weight+Number(label),from+path]);
    }).sort(([a],[b]) => a-b);
  }
  assert.deepEqual(routes(initial.observations,'D').slice(0,2),[[8,'DPMO'],[10,'DMO']]);
  assert.deepEqual(routes(updated.observations,'D').slice(0,2),[[10,'DMO'],[11,'DPO']]);
  assert.deepEqual(initial.observations.edges.map(edge => edge.id),updated.observations.edges.map(edge => edge.id));
  assert.ok(initial.observations.edges.every(edge => !edge.directed));
  assert.doesNotMatch(initial.svg, /marker-end|<polygon/);
});

test('rewiring one relay keeps the existing layers and changes only its downstream reach', () => {
  const {readFileSync} = require('node:fs');
  const source = readFileSync(require.resolve('./examples/studies/cycle-graph-radio.dd'),'utf8');
  const palette = resolveProfile().palette.light;
  const before = graphRenderer(parseGraph(source),palette).sample(0).observations;
  const after = graphRenderer(parseGraph(source.replace('B->D','B->C')),palette).sample(0).observations;
  const pathsFromB = edges => edges.filter(edge => edge.from === 'B').flatMap(first =>
    edges.filter(edge => edge.from === first.to).map(second => 'B'+first.to+second.to));
  assert.deepEqual(pathsFromB(before.edges),['BDE','BDF']);
  assert.deepEqual(pathsFromB(after.edges),['BCE']);
  assert.deepEqual(after.nodes,before.nodes);
  assert.equal(after.nodes[0].at[0],after.nodes[1].at[0]);
  assert.deepEqual(after.edges.filter(edge => edge.from !== 'B'),before.edges.filter(edge => edge.from !== 'B'));
});

test('the portable module renders all six studies with a plain JavaScript host', () => {
  const {readFileSync} = require('node:fs');
  const {runInNewContext} = require('node:vm');
  const {validateStaticSubset} = require('./generation.cjs');
  const {palette} = resolveProfile();
  const module = {exports:{}};
  runInNewContext(readFileSync(require.resolve('./graph.cjs'),'utf8'),{module});
  const studies = require('./examples/studies/cycle-graph.json');
  assert.equal(new Set(studies.map(study => study.key)).size,6);
  for (const study of studies) {
    const source = readFileSync(require.resolve('./examples/studies/'+study.key+'.dd'),'utf8');
    const spec = module.exports.parseGraph(source);
    assert.equal(spec.title,study.title);
    for (const colors of Object.values(palette)) {
      const frame = module.exports.graphRenderer(spec,colors).render(study.mode);
      assert.equal(validateStaticSubset(frame.svg).scriptCount,0);
      assert.doesNotMatch(frame.svg,/NaN|Infinity|<foreignObject/);
    }
  }
});

test('invalid graph statements, undeclared endpoints and excessive inputs fail early', () => {
  for (const [source,diagnostic] of [
    ['layer(A)', /graph\(\)/],
    ['graph(); layer(A); A->B', /Unknown graph node: B/],
    ['graph(); layer(A); layer(A)', /Duplicate graph node/],
    ['graph(); layer(A,B); A--B; B--A', /Duplicate graph edge/],
    ['graph(); layer(A); node(A,"text",orange)', /Unknown graph color role/],
    ['graph(); layer(A); A->A("x",primary,solid,below)', /Loop side/],
    ['graph(); layout(compact); layer(A,B)', /single-state layers/],
    ['graph(); layer('+Array.from({length:65},(_,i) => i).join(',')+')', /64 nodes/],
    ['graph(); layer(A); '+Array.from({length:257},(_,i) => 'edge'+i+':A->A').join(';'), /256 edges/],
    ['graph(); layer(A); title("'+('x'.repeat(101))+'")', /100 printable characters/],
    ['graph(); '+(' '.repeat(8192)), /8192 characters/]
  ]) assert.throws(() => parseGraph(source),diagnostic);
});
test('large layers preserve visible connections and distinct centers', () => {
  for (const layout of ['right','up','down']) {
    const source='graph();layout('+layout+');layer(A,B,C,D,E,F,G,H,I,J);A->B';
    const {observations:{nodes},svg}=graphRenderer(parseGraph(source),resolveProfile().palette.light).sample(0);
    const [a,b]=nodes.map(n=>n.at);
    assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>=64);
    assert.doesNotMatch(svg,/NaN|Infinity/);
  }
});

test('short state names use a compact span even without a layout directive',()=>{
  for(const source of [parity,parity.replace('layout(compact);','')+';node(E,"q₀");node(O,"q₁")']){
    const {nodes}=graphRenderer(parseGraph(source),resolveProfile().palette.dark).sample(0).observations
    const [a,b]=nodes.map(n=>n.at[0])
    assert.equal((a+b)/2,source.includes("layout(compact)")?260:165)
    assert.ok(b-a>=110 && b-a<=132)
  }
})
