import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {gallery} from '../engine/examples/gallery.js';
import {showcase2D} from '../engine/examples/showcase-2d.js';
import {showcase3D} from '../engine/examples/showcase-3d.js';
import {list,draw,figure} from '../catalog.mjs';
import {renderDiagram,renderMath,Row,Tangent,Lens,svg,SphereStudy} from '../index.mjs';
import {png} from '../raster.mjs';

test('all 43 original gallery drawings retain their original SVG serialization',()=>{
  const original=[...gallery,...showcase2D,...showcase3D];
  assert.equal(original.length,43);
  for(const {scene,id} of original) {
    const expected=renderDiagram(scene,renderMath,{idPrefix:id,labelPlacementPrecision:3});
    assert.ok(draw(id)===expected,id);
  }
});
for(const name of ['properties','aristotelian','expression','inductive','recursive']){
  const id=name+'-1';
  test(id+' is byte identical to the SVG in the original layout archive',()=>{
    const file=read(new URL('./fixtures/'+id+'.svg',import.meta.url),'utf8');
    assert.equal(draw(id),file);
  });
}
test('all examples, including every workbench and flashcard illustration, export standalone',()=>{
  assert.equal(list().length,93);
  for(const {id} of list()){
    const xml=draw(id,{},{theme:'dark'});
    assert.ok(xml.startsWith('<svg ')&&xml.endsWith('</svg>'),id);
    assert.ok(!/NaN|Infinity|merror|<foreignObject|<script|(?:xlink:)?href="(?:https?:|file:)/.test(xml),id);
    const keys=[...xml.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
    assert.equal(keys.length,new Set(keys).size,id);
    for(const [,key] of xml.matchAll(/url\(#([^)]+)\)/g))assert.ok(keys.includes(key),id+' #'+key);
  }
});
test('separate instances can share an inline document and marker names',()=>{
  const row=Row([Tangent(),Tangent(),Lens(),Lens()]);
  const a=svg(row,{prefix:'A'}),b=svg(row,{prefix:'B'});
  const ids=[...(a+b).matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
  // Each row contains four arrow markers and two lens cutouts.
  assert.equal(ids.length,12);
  assert.equal(ids.length,new Set(ids).size);
  for(const [,key] of (a+b).matchAll(/url\(#([^)]+)\)/g))assert.ok(ids.includes(key));
  assert.throws(()=>svg(row,{prefix:'"bad'}));
});
test('linked section disk radius and area agree at h = 0 and h = 0.8',()=>{
  for (const [height,area,r] of [[0,'3.142',94],[.8,'1.131',56.4],[-.8,'1.131',56.4]]){
    const x=svg(SphereStudy({height}));
    const circles=[...x.matchAll(/<circle [^>]*\br="([\d.]+)"/g)].map(m=>Number(m[1]));
    assert.ok(circles.some(x=>Math.abs(x-r)<1e-7));
    assert.ok(x.includes('A\\approx '+area));
  }
});
test('the lens has two intersections, a tangency or no boundary crossings',()=>{
  for(const [d,count] of [[0,0],[.5,2],[1.9,2],[2,1],[2.1,0]]){
    const scene=figure('lens',{d});
    assert.equal(scene.children.filter(x=>x.tag==='circle'&&x.attrs.r===3.8).length,count);
  }
});
test('nondefault parameters validate ranges and unknown keys',()=>{
  assert.throws(()=>draw('sphere-study',{height:1}));
  assert.throws(()=>draw('tangent',{a:NaN}));
  assert.throws(()=>draw('torus-cycles',{majorRadius:.4}));
  assert.throws(()=>draw('normal-area',{lo:0,hi:0}));
  assert.throws(()=>draw('tangent',{arbitrary:'test'}));
  assert.throws(()=>draw('helicoid',{h:Infinity}));
  assert.throws(()=>draw('properties-1',{n:3.5}));
  assert.notEqual(draw('properties-1',{n:5}),draw('properties-1'));
  assert.notEqual(draw('torus-cycles',{azimuth:.5}),draw('torus-cycles'));
});
test('FFmpeg handles large SVGs as well as compact card artwork',async()=>{
  for(const id of ['torus-cycles','properties-1','sphere-study']){
    const bytes=await png(draw(id,{},{theme:'dark'}),680);
    assert.equal(bytes.readUInt32BE(16),680);
    assert.ok(bytes.length>5000);
  }
});

test('a compact vertical section reuses both panels without shrinking their labels',()=>{
  const stack=SphereStudy({layout:'stack',height:.5});
  assert.deepEqual(stack.viewBox,[0,0,360,615]);
  assert.ok(svg(stack).includes('A\\approx 2.356'));
  assert.throws(()=>draw('sphere-study',{layout:'diagonal'}));
});

test('all 68 default SVGs match the separately compiled reference',async()=>{
  const {createHash}=await import('node:crypto');
  const hashes=JSON.parse(read(new URL('./fixtures/original.sha256.json',import.meta.url),'utf8'));
  assert.equal(Object.keys(hashes).length,68);
  for(const [id,expected] of Object.entries(hashes))
    assert.equal(createHash('sha256').update(draw(id)).digest('hex'),expected,id);
});
test('the portable module works without its source tree and matches the package',async()=>{
  const bundle=await import('../Math-Diagrams.mjs');
  assert.deepEqual(bundle.list(),list());
  for(const id of ['tangent','sphere-study','properties-1','lens','torus-slice'])
    assert.ok(bundle.draw(id)===draw(id),id);
});
