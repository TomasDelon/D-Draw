import test from 'node:test';
import assert from 'node:assert/strict';
import {presets} from '../engine/studio/construction-presets.mjs';
import {buildConstruction} from '../engine/studio/constructions.mjs';

const torus=presets.find(s=>s.id==='torus-slice');
const empty=new Set();

test('only the moving section is sent on additional preview frames',()=>{
  for(const id of ['torus-slice','sphere-slice','helicoid']){
    const s=presets.find(p=>p.id===id),name=s.animation.parameter;
    const base={idPrefix:'live',width:720,staticLayers:empty};
    const first=buildConstruction(s,{},base);
    const second=buildConstruction(s,{[name]:s.params[name].min},{...base,staticLayers:first.staticLayers});
    assert.deepEqual(first.staticLayers,second.staticLayers,id);
    const [key]=first.staticLayers;
    assert.ok(first.svg.includes('<g data-static-layer="'+key+'"><path'),id);
    assert.ok(second.svg.includes('<g data-static-layer="'+key+'"></g>'),id);
    assert.ok(second.svg.length < first.svg.length/10,id);
    assert.ok(first.spatial.positions===second.spatial.positions,id);
    assert.notDeepEqual(first.spatial.sectionLines,second.spatial.sectionLines,id);
    const full=buildConstruction(s,{[name]:s.params[name].min},{idPrefix:'live',width:720});
    assert.ok(full.svg.length>second.svg.length*10,id);
    assert.ok(!full.svg.includes('data-static-layer='),id);
  }
});

test('width, palette and geometric edits invalidate mounted surface layers',()=>{
  const initial=buildConstruction(torus,{}, {width:600,staticLayers:empty});
  for(const opts of [{width:650},{width:600,theme:'light'}]){
    const r=buildConstruction(torus,{}, {...opts,staticLayers:initial.staticLayers});
    assert.notDeepEqual(r.staticLayers,initial.staticLayers);
    assert.match(r.svg,/<g data-static-layer="[^"]+"><path/);
  }
  const edited=structuredClone(torus);edited.panels[0].objects[0].yaw=1.2;
  const r=buildConstruction(edited,{}, {width:600,staticLayers:initial.staticLayers});
  assert.notDeepEqual(r.staticLayers,initial.staticLayers);
});

test('orbit-only updates preserve exact section geometry without drawing SVG',()=>{
  const full=buildConstruction(torus,{h:.25},{width:600});
  const orbit=buildConstruction(torus,{h:.25},{spatialOnly:true});
  assert.equal(orbit.svg,null);
  assert.equal(full.spatial.positions,orbit.spatial.positions);
  assert.equal(full.spatial.indices,orbit.spatial.indices);
  assert.deepEqual(full.spatial.sectionLines,orbit.spatial.sectionLines);
});
