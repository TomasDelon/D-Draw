import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene3D,svg} from '../index.mjs';
import {resolveProps} from '../catalog.mjs';
import {recipe,supportsPreview,describeInteractive} from '../interactive/recipe.mjs';

test('fixed world frame keeps the origin and scale across rotations',()=>{
  const scene=new Scene3D().addSegment([-1,0,0],[1,0,0],{});
  const frame={center:[0,0,0],radius:2};
  for(let i=0;i<36;i++){
    const camera={azimuth:i*Math.PI/18,elevation:Math.PI*Math.sin(i)/2};
    const view=scene.render(camera,[68,57,384,213],{frame});
    assert.equal(view.scale,213/4);
    assert.deepEqual(view.project([0,0,0]),[260,163.5]);
    for(const point of [[1,0,0],[-1,0,0]]){
      const p=view.project(point);
      assert(Math.hypot(p[0]-260,p[1]-163.5)<=view.scale+.001);
    }
  }
  assert.throws(()=>scene.render({azimuth:0,elevation:0},[0,0,1,1],{frame:{center:[0,0,0],radius:0}}),/frame/);
});
test('dense previews retain the same mathematical recipe and framing',()=>{
  for(const [id,p] of [['sphere-section',{height:.8}],['torus-cycles',{majorRadius:2,minorRadius:.7}]]){
    assert(supportsPreview(id));
    const full=recipe(id,p,'light'),preview=recipe(id,p,'light',{preview:true});
    assert.deepEqual(preview.viewBox,full.viewBox);
    assert.equal(preview.title,full.title);
    const count=s=>s.children.filter(n=>n.attrs?.['data-material']).length;
    assert(count(preview)<count(full)/3);
    const formulas=s=>s.children.filter(n=>n.kind==='math').map(n=>n.tex);
    assert.deepEqual(formulas(preview),formulas(full));
    for(const scene of [full,preview])assert.doesNotMatch(svg(scene,{theme:'light'}),/NaN|Infinity|merror/);
  }
  assert.equal(supportsPreview('tangent'),false);
});
test('discovery exposes real handle and camera capabilities',()=>{
  const tangent=describeInteractive('tangent'),sphere=describeInteractive('sphere-section');
  assert.deepEqual(tangent.handles,['a']);assert.equal(tangent.orbit,false);
  assert.equal(tangent.parameters.a.minimum,-1.75);
  assert.equal(sphere.orbit,true);assert.equal(sphere.adaptivePreview,true);
  assert.equal(sphere.parameters.height.maximum,.95);
});
test('validation does not require rendering a scene',()=>{
  assert.deepEqual(resolveProps('sphere-section',{height:.8}),{height:.8});
  assert.throws(()=>resolveProps('sphere-section',{height:2}),/Invalid/);
  assert.throws(()=>resolveProps('helix',{unexpected:true}),/Unknown prop/);
});
