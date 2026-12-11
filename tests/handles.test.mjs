import test from 'node:test';
import assert from 'node:assert/strict';
import {recipe,describeInteractive,handlePatch,constrainPatch,describeHandles} from '../interactive/recipe.mjs';
import {figure} from '../catalog.mjs';
import {checkLabels,svg} from '../index.mjs';

const near=(x,y)=>assert(Math.abs(x-y)<1e-8,`${x} != ${y}`);
const vec=(a,b)=>a.map((v,i)=>v-b[i]);
const dot=([x,y],[u,v])=>x*u+y*v;
const center=({attrs})=>[attrs.cx,attrs.cy];
const tip=({attrs})=>[attrs.x2,attrs.y2];
const finiteArtwork=scene=>{
  assert.doesNotMatch(svg(scene),/NaN|Infinity|merror|md-handle/);
  assert.deepEqual(checkLabels(scene).issues,[]);
};

test('discovery includes both coordinates and keeps the original scalar handle API',()=>{
  const sets={
    tangent:{a:['a']},lens:{d:['d']},'triangle-study':{apexX:['apexX','apexY']},
    'vector-projection-study':{vectorX:['vectorX','vectorY'],angle:['angle']},
    'normal-area':{lo:['lo'],hi:['hi']},'linear-map-study':{a:['a','c'],b:['b','d']}
  };
  for(const [id,keys] of Object.entries(sets)){
    const spec=describeInteractive(id);
    assert.deepEqual(spec.handles,Object.keys(keys));
    assert.deepEqual(spec.handleParameters,keys);
    for(const h of recipe(id,{}).handles){
      const values=Object.fromEntries(keys[h.parameter].map(k=>[k,spec.parameters[k].default]));
      assert.deepEqual(handlePatch(h,h.at,spec.parameters),values,id);
    }
    assert.equal(figure(id).handles,undefined);
  }
});

test('one drag of C updates both coordinates, preserves AB and recomputes the centroid',()=>{
  const id='triangle-study',props=describeInteractive(id).parameters;
  const first=recipe(id,{}),h=first.handles[0];
  for(const [x,y] of [[-1.5,.7],[0,4.5],[4,.7],[5.5,4.5],[2,1.8]]){
    const next=recipe(id,{apexX:x,apexY:y});
    assert.deepEqual(handlePatch(h,next.handles[0].at,props),{apexX:x,apexY:y});
    const knots=s=>s.children.filter(n=>n.tag==='circle'&&n.attrs.r===2.8).map(center);
    const [A,B,C]=knots(next);
    assert.deepEqual([A,B],knots(first).slice(0,2));
    assert.deepEqual(C,next.handles[0].at);
    const G=center(next.children.find(n=>n.tag==='circle'&&n.attrs.r===3.8));
    G.forEach((v,i)=>near(v,(A[i]+B[i]+C[i])/3));
    finiteArtwork(next);
  }
  assert.deepEqual(handlePatch(h,[1e5,1e5],props),{apexX:5.5,apexY:.7});
  assert.deepEqual(handlePatch(h,[-1e5,-1e5],props),{apexX:-1.5,apexY:4.5});
});

test('right and obtuse triangles keep perpendicular altitude feet inside the viewport',()=>{
  for(const [apexX,apexY] of [[-1.5,1.5],[0,.7],[4,4.5],[5.5,.7],[2,2]]){
    const scene=recipe('triangle-study',{apexX,apexY,construction:'altitudes'});
    const points=r=>scene.children.filter(n=>n.tag==='circle'&&n.attrs.r===r).map(center);
    const V=points(2.8),feet=points(2.2);
    assert.equal(feet.length,3);
    feet.forEach(([x,y],i)=>{
      assert(x>0&&x<520&&y>0&&y<300);
      near(dot(vec(V[i],[x,y]),vec(V[(i+1)%3],V[(i+2)%3])),0);
    });
    finiteArtwork(scene);
    finiteArtwork(recipe('triangle-study',{apexX,apexY,construction:'angles'}));
  }
});

test('vector tip and line angle are independent, including zero and aligned vectors',()=>{
  const id='vector-projection-study',props=describeInteractive(id).parameters;
  const [tipHandle,lineHandle]=recipe(id,{}).handles;
  for(const [x,y,angle] of [[0,0,.32],[2,0,0],[0,1.5,0],[-3,2.5,-1.5],[3,-2.5,1.5],[1.1,2.3,-.56]]){
    const scene=recipe(id,{vectorX:x,vectorY:y,angle});
    const [V,D]=scene.handles.map(h=>h.at);
    assert.deepEqual(handlePatch(tipHandle,V,props),{vectorX:x,vectorY:y});
    assert.deepEqual(handlePatch(lineHandle,D,props),{angle});
    const [O,P]=scene.children.filter(n=>n.tag==='circle').map(center);
    near(dot(vec(V,P),vec(D,O)),0);
    near(dot(vec(P,O),[Math.sin(angle),Math.cos(angle)]),0);
    if(x||y)assert.deepEqual(tip(scene.children.find(n=>n.attrs?.['marker-end'])),V);
    assert(Math.hypot(...vec(V,D))>15);
    finiteArtwork(scene);
  }
  const zero=recipe(id,{vectorX:0,vectorY:0}).handles[0].at;
  assert.deepEqual(handlePatch(lineHandle,zero,props),{angle:.32});
});

test('normal bounds cannot cross through a drag, keyboard step or slider',()=>{
  const id='normal-area',props=describeInteractive(id).parameters;
  for(const [lo,hi,left,right] of [[-1,1,.95,-.95],[0,.05,0,.05],[-.133,.231,.2,-.1],[-3.5,-3.499,-3.5,-3.45],[3.499,3.5,3.45,3.5]]){
    const scene=recipe(id,{lo,hi}),[a,b]=scene.handles;
    assert.deepEqual(handlePatch(a,[1e4,0],props),{lo:left});
    assert.deepEqual(handlePatch(b,[-1e4,0],props),{hi:right});
    assert.deepEqual(constrainPatch(scene,{lo:3.5},props),{lo:left});
    assert.deepEqual(constrainPatch(scene,{hi:-3.5},props),{hi:right});
    assert(Math.hypot(...vec(a.at,b.at))>20);
    finiteArtwork(scene);
  }
  assert.throws(()=>recipe(id,{lo:1,hi:1}),/increasing interval/);
});

test('dragging either matrix column in a cropped row or stack leaves the source grid intact',()=>{
  const id='linear-map-study',props=describeInteractive(id).parameters;
  for(const layout of ['row','stack']){
    const initial=recipe(id,{layout}),[first,second]=initial.handles;
    for(const [a,b,c,d] of [[-2,2,2,-2],[1.1,-.8,.6,1.7],[0,0,0,0]]){
      const scene=recipe(id,{layout,a,b,c,d}),[U,V]=scene.handles.map(h=>h.at);
      assert.deepEqual(handlePatch(first,U,props),{a,c});
      assert.deepEqual(handlePatch(second,V,props),{b,d});
      assert.deepEqual(initial.children[0],scene.children[0]);
      assert.notDeepEqual(initial.children[1],scene.children[1]);
      for(const [x,y] of [U,V])assert(layout==='row'?x>324&&x<648&&y>0&&y<300:x>0&&x<324&&y>300&&y<600);
      finiteArtwork(scene);
    }
  }
});

test('bad coordinates and malformed handle output never produce a partial update',()=>{
  const id='triangle-study',props=describeInteractive(id).parameters;
  const h=recipe(id,{}).handles[0];
  for(const point of [[NaN,0],[2,Infinity],[3]])assert.throws(()=>handlePatch(h,point,props),/finite/);
  for(const raw of [0,[2],[1,2,3],[0,NaN]])assert.throws(()=>handlePatch({...h,fromPoint:()=>raw},h.at,props));
  assert.throws(()=>handlePatch({...h,parameters:['apexX','missing']},h.at,props),/Unknown/);
  assert.throws(()=>handlePatch({...h,parameters:['apexX','apexX']},h.at,props),/primary/);
  assert.throws(()=>describeHandles({handles:[h,h]},props),/Duplicate handle/);
  for(const bad of [{at:[0,Infinity]},{fromPoint:null},{constrain:4},{parameters:['apexX','construction']}]){
    assert.throws(()=>describeHandles({handles:[{...h,...bad}]},props),/Invalid handle/);
  }
});
