import test from 'node:test';
import assert from 'node:assert/strict';
import { showcase2D } from '../engine/examples/showcase-2d.js';
import { renderDiagram } from '../engine/src/core.js';
import { renderMath } from '../engine/src/mathjax.js';
import {
  Tangent, RootsOfUnity, NormalArea, Fourier, Plot2D, Axes, palette2D
} from '../components/planar.mjs';

const recipes = {
  tangent: Tangent, 'roots-unity': RootsOfUnity, 'normal-area': NormalArea, fourier: Fourier
};

for (const [id, component] of Object.entries(recipes)) {
  test(id + ' reproduces the original nodes and math SVG', () => {
    const expected = showcase2D.find(example => example.id === id).scene;
    const scene = component();
    const options = { idPrefix: id, labelPlacementPrecision: 3 };
    assert.deepEqual(scene, expected);
    assert.equal(renderDiagram(scene, renderMath, options), renderDiagram(expected, renderMath, options));
  });
}

test('tangent point and slope follow the chosen abscissa, including zero', () => {
  for (const a of [-1.75, -1.25, -.45, 0, .21, .333333, 1.75]) {
    const diagram = Tangent({ a });
    const dot = diagram.children.find(node => node.tag === 'circle');
    assert.equal(dot.attrs.cx, 238+66*a);
    assert.equal(dot.attrs.cy, 222-42*(a*a));
    const graph = diagram.children.filter(n=>n.tag==='path')[1];
    const samples = graph.attrs.d.split(' ').reduce((arr, v, i) => {
      if (!(i%2)) arr.push([(Number(v.slice(1)) - 238)/66]);
      else arr.at(-1).push((222-Number(v))/42);
      return arr;
    }, []);
    for (const [x,y] of samples) assert.ok(Math.abs(y - (2*a*x-a*a)) < .00005);
    assert.equal(diagram.children.filter(n=>n.kind==='math').length, 6);
    assert.doesNotMatch(renderDiagram(diagram,renderMath), /NaN|Infinity|merror/);
  }
});

test('roots of unity remain on the unit circle, including two-digit subscripts', () => {
  for (const n of [3,4,9,12,24]) {
    const diagram = RootsOfUnity({ n });
    const dots = diagram.children.filter(node=>node.tag==='circle' && node.attrs.r < 5);
    assert.equal(dots.length, n);
    for (const { attrs } of dots) {
      assert.ok(Math.abs(Math.hypot(attrs.cx-260,attrs.cy-170)-91) < 1e-10);
    }
    if (n>=11) assert.ok(diagram.children.some(n=>n.tex==='z_{10}'));
  }
});

test('probabilities and Fourier harmonics update in the exported math', () => {
  const area = NormalArea({lo:-1.5,hi:.8});
  assert.ok(area.children.some(n=>n.tex==='\\approx0.7213'));
  for (const scene of [area, NormalArea({lo:.27453,hi:.27455}), Fourier({order:1}), Fourier({order:31})]) {
    assert.doesNotMatch(renderDiagram(scene,renderMath), /NaN|Infinity|merror/);
  }
});

test('ordinary JavaScript functions and custom SVG pieces share one projection', () => {
  const diagram = Plot2D({id:'sine',formula:'f(x)=\\sin x',x:[-4,4],y:[-2,2]},g => [
    g.area(Math.sin,[0,Math.PI]), g.curve(Math.sin), g.point([1,1]),
    g.vector([0,0],[1,1],palette2D.orange), g.label('P',[1,1])
  ]);
  const image = renderDiagram(diagram,renderMath);
  assert.ok(image.includes('clip-path="url(#arrow-sine-plot)"'));
  assert.ok(image.includes('cx="314" cy="112.5"'));
  assert.ok(image.includes('marker-end="url(#arrow-sine)"'));
  assert.ok(image.includes('data-tex="P"'));
});

test('invalid or unbounded input fails before building a large tree', () => {
  for (const draw of [
    ()=>Tangent({a:2}), ()=>Tangent({a:NaN}), ()=>RootsOfUnity({n:3.5}), ()=>RootsOfUnity({n:25}),
    ()=>Fourier({order:4}), ()=>Fourier({order:Infinity}), ()=>NormalArea({lo:1,hi:-1}),
    ()=>Axes({step:0}), ()=>Axes({step:1e-200}), ()=>Axes({x:[5,5]}), ()=>Axes().curve(x=>x,[-1,1],{},1e8)
  ]) assert.throws(draw, RangeError);
});
