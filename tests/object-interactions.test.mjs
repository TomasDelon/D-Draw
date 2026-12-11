import test from 'node:test';
import assert from 'node:assert/strict';
import {interactionObject,describeObjects,regionDistance,closestRegionPoint,objectPatch,actionCoverage,mapObject} from '../interactive/objects.mjs';
import {planInteraction} from '../interactive/interaction.mjs';
import {compileRecipe} from '../interactive/custom.mjs';
import {recipe,descriptor} from '../interactive/recipe.mjs';
import {checkLabels,svg} from '../index.mjs';
import {Row} from '../components/compose.mjs';
import triangle from '../examples/custom-triangle-reveal.mjs';
import {triangleGeometry} from '../components/studies.mjs';
const p={x:{type:'number',minimum:0,maximum:10,step:1},side:{type:'string',enum:['none','AB','BC']}};
const segment=[[0,0],[10,0]];
const action=(id,value)=>interactionObject(id,segment,{label:id,patch:{side:value},toggle:{side:'none'}});
test('object metadata validates handles, IDs, regions and finite patches',()=>{
  const drag=interactionObject('v',segment,{drag:'x',label:'Vector'});
  const o=action('ab','AB'),scene={handles:[{parameter:'x'}],objects:[drag,o]};
  assert.deepEqual(describeObjects(scene,p).map(o=>o.kind),['drag','action']);
  assert.throws(()=>describeObjects({...scene,objects:[drag,drag]},p),/Invalid interaction object/);
  assert.throws(()=>describeObjects({objects:[drag]},p),/existing handle/);
  assert.throws(()=>describeObjects({objects:[action('bad','AC')]},p),/Invalid object action value/);
  assert.throws(()=>describeObjects({objects:[interactionObject('bad',[[0,0],[NaN,1]],{label:'Bad'})]},p),/Invalid/);
});
test('closest point and distance use actual segments and closed regions',()=>{
  const s=interactionObject('line',segment,{label:'Line'});
  assert.deepEqual(closestRegionPoint(s,[6,3]),[6,0]);
  assert.equal(regionDistance(s,[6,3]),3);
  assert.equal(regionDistance(s,[-3,4]),5);
  const a=interactionObject('area',[[0,0],[5,0],[5,5],[0,5]],{label:'Area',closed:true,fill:true});
  assert.equal(regionDistance(a,[2,2]),0);
  assert.equal(regionDistance(a,[8,2]),3);
  assert.deepEqual(mapObject(s,([x,y])=>[x+20,y+5]).points,[[20,5],[30,5]]);
});
test('only complete independent actions remove a fallback parameter control',()=>{
  const a=action('ab','AB'),b=action('bc','BC');
  assert.deepEqual(objectPatch(a,{side:'AB'}),{side:'none'});
  assert.deepEqual(objectPatch(a,{side:'BC'}),{side:'AB'});
  assert.deepEqual(actionCoverage([a],p),[]);
  assert.deepEqual(actionCoverage([a,b],p),['side']);
  assert.deepEqual(planInteraction({mode:'minimal',controls:['x','side'],props:p,objects:[a,b],handles:[{parameter:'x'}]}),{parameters:[],timeline:false});
  assert.deepEqual(planInteraction({mode:'toolbar',controls:['side'],props:p,objects:[a,b]}).parameters,['side']);
});
test('triangle side actions reveal mathematically perpendicular altitudes across sampled apex positions',()=>{
  for(const x of [.6,1.5,3.4])for(const y of [1.3,2.6,3.3])for(const side of ['none','AB','BC','CA']){
    const s=triangle.build({x,y,side});
    assert.equal(s.objects.length,3);assert.equal(checkLabels(s).issues.length,0);
    const line=s.children.find(n=>n.attrs?.['data-altitude']);
    if(side==='none'){assert.equal(line,undefined);continue}
    const i=['BC','CA','AB'].indexOf(side);
    const g=triangleGeometry([0,0],[4,0],[x,y]),v=g.vertices[i],f=g.feet[i];
    const b=g.vertices[(i+1)%3],c=g.vertices[(i+2)%3];
    assert(Math.abs((v[0]-f[0])*(c[0]-b[0])+(v[1]-f[1])*(c[1]-b[1]))<1e-10);
    assert.equal(line.attrs['data-altitude'],side);
  }
});
test('registered vector and plane regions reuse the validated handles; pole keeps fallback',()=>{
  const v=recipe('vector-projection-study',{},'light');
  assert.deepEqual(describeObjects(v,descriptor('vector-projection-study').props).map(o=>o.kind),['drag','drag','inspect']);
  const p0=recipe('sphere-section',{},'light',{preview:true}),p1=recipe('sphere-section',{height:.65},'light',{preview:true});
  assert(Math.abs(p0.handles[0].fromPoint(p1.handles[0].at)-.65)<.0001);
  assert.equal(p0.objects[0].drag,'height');
  assert.equal(recipe('sphere-section',{elevation:1.55},'light',{preview:true}).handles,undefined);
});
test('finite label variants allow continuous geometry and preserve compact SVGs',async()=>{
  const r=await compileRecipe('./examples/custom-triangle-reveal.mjs');
  assert.equal(r.describe().labelMode,'discrete');
  const xml=r.svg({x:1.67,y:2.13,side:'BC'});
  assert(Buffer.byteLength(xml)<105000);
  assert(!r.sharedRuntime().includes('vendor/mathjax'));
  assert(!svg(r.scene({side:'AB'})).includes('md-object'));
});
test('composed object targets follow panel translation and reject cropped regions',()=>{
  const a={viewBox:[0,0,20,20],children:[],objects:[interactionObject('a',[[2,2],[5,2]],{label:'A'})]};
  const b={viewBox:[0,0,20,20],children:[],objects:[interactionObject('b',[[3,3],[8,3]],{label:'B'})]};
  const row=Row([a,b],{gap:4,interactive:true});
  assert.deepEqual(row.objects[1].points,[[27,3],[32,3]]);
  assert.throws(()=>Row([a],{interactive:true,crops:[[4,0,10,10]]}),/crosses a panel crop/);
});
