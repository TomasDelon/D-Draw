import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {Axes,Tangent,Lens,svg} from '../index.mjs';
import {list,figure} from '../catalog.mjs';
const file=new URL('../interactive/export.mjs',import.meta.url);
test('registered recipes export a standalone SVG with the existing poster and an inline runtime',async()=>{
  assert.ok(existsSync(file),'interactive export module is not implemented');
  const {createInteractiveSVG}=await import(file.href);
  const markup=createInteractiveSVG('tangent',{a:1},{theme:'light'},'/* fixture runtime */');
  assert.match(markup,/^<svg\b/);
  assert.ok(markup.includes(svg(figure('tangent',{a:1}),{theme:'light',prefix:'poster'})));
  assert.match(markup,/<metadata id="md-config">/);
  assert.match(markup,/<script[^>]*><!\[CDATA\[/);
  assert.ok(markup.includes('/* fixture runtime */'));
});
test('inverse projection is shared with the drawing',()=>{
  const g=Axes({origin:[238,222],units:[66,42]});
  assert.equal(typeof g.unproject,'function','missing inverse projection');
  for(const p of [[0,0],[1,1],[-1.2,2.1]])g.unproject(g.p(p)).forEach((v,i)=>assert.ok(Math.abs(v-p[i])<1e-10));
});
test('tangent handles use the real construction and constrain contact to the curve',()=>{
  const scene=Tangent({a:.8,labels:'auto',stable:true});
  assert.ok(scene.handles?.length,'missing construction handle');
  const h=scene.handles[0];
  assert.equal(h.parameter,'a');
  assert.deepEqual(h.at,[238+66*.8,222-42*(.8*.8)]);
  assert.ok(Math.abs(h.fromPoint([238-66,170])+1)<1e-10);
});
test('lens handle keeps the centers symmetric',()=>{
  const scene=Lens({d:1.15,interactive:true});
  assert.equal(scene.handles?.[0]?.parameter,'d');
  assert.ok(Math.abs(scene.handles[0].fromPoint([350,161])-2)<1e-10);
});
test('invalid exports reject bad recipe IDs and parameters',async()=>{
  assert.ok(existsSync(file),'interactive export module is not implemented');
  const {createInteractiveSVG}=await import(file.href);
  assert.throws(()=>createInteractiveSVG('missing',{}, {},'test'),/Unknown/);
  assert.throws(()=>createInteractiveSVG('tangent',{a:99},{},'test'),/Invalid/);
  assert.throws(()=>createInteractiveSVG('tangent',{}, {theme:'bad'},'test'),/theme/);
});
