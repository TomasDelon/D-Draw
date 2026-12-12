import test from 'node:test';
import assert from 'node:assert/strict';
import {compileRegistered,selectedRecipes} from '../interactive/registered.mjs';
import {compileRecipe} from '../interactive/custom.mjs';
import {recipe,descriptor} from '../interactive/recipe.mjs';
import {createInteractiveSVG} from '../interactive/export.mjs';
import {checkLabels,svg} from '../index.mjs';
import {Axes} from '../components/planar.mjs';

const poster=xml=>xml.slice(0,xml.indexOf('<script'));
const vectorStates=[{}, {vectorX:0,vectorY:0},{angle:0,vectorX:2,vectorY:0},
  {angle:0,vectorX:0,vectorY:2},{angle:-1.43,vectorX:-2.7,vectorY:2.1},
  {angle:.12345,vectorX:1.2345,vectorY:-.789}];
const sphereStates=[{}, {height:0},{height:-.95},{height:.95},{height:.12345},
  {height:-.1234},{height:-.12345},{height:.3123456789},
  {height:.64,elevation:1.55},{height:-.4,elevation:-1.55},
  {azimuth:2.8,elevation:-.8,material:'shaded'}];
test('selection is explicit; unsupported IDs retain the full-catalog route',async()=>{
  assert.deepEqual(selectedRecipes(),['vector-projection-study','sphere-section']);
  await assert.rejects(compileRegistered('tangent'),/full catalog/);
  await assert.rejects(compileRegistered('__proto__'),/full catalog/);
});
for(const [id,states,mode,cap] of [
  ['vector-projection-study',vectorStates,'discrete',120000],
  ['sphere-section',sphereStates,'numeric',900000]
]){
  test(id+' preserves registered poster, live geometry, options and bounds',async()=>{
    const r=await compileRegistered(id);
    assert.equal(r.describe().labelMode,mode);
    assert.deepEqual(r.describe().parameters,descriptor(id).props);
    assert.doesNotMatch(r.sharedRuntime(),/vendor\/mathjax|catalog\.mjs|engine\/examples\/gallery/);
    const xml=r.svg();
    assert(Buffer.byteLength(xml)<cap);
    for(const params of states)for(const theme of ['light','dark']){
      const original=createInteractiveSVG(id,params,{theme},'/* reference */');
      assert.equal(poster(r.svg(params,{theme})),poster(original));
      for(const preview of [false,true]){
        const a=r.scene(params,{theme,preview}),b=recipe(id,params,theme,{preview});
        assert.equal(svg(a,{theme}),svg(b,{theme}));
        assert.deepEqual(a.handles?.map(h=>h.at),b.handles?.map(h=>h.at));
        assert.deepEqual(a.objects,b.objects);
      }
    }
    assert.throws(()=>r.svg({unknown:1}),/Unknown/);
  });
}
test('new secant uses one exact projection for both geometry and drag constraint',async()=>{
  const r=await compileRecipe('./examples/custom-secant-limit.mjs');
  const g=Axes({x:[-1,2.2],y:[-.35,4.6],step:1});
  assert.equal(r.describe().labelMode,'numeric');
  for(let i=0;i<30;i++){
    const h=.05+1.45*i/29,s=r.scene({h}),Q=[.4+h,(.4+h)**2];
    const handle=s.handles[0];
    assert.deepEqual(handle.at,g.p(Q));
    assert(Math.abs(handle.fromPoint(g.p(Q))-h)<1e-12);
    const secant=s.objects[0];
    for(const point of secant.points){
      const [x,y]=g.unproject(point);
      assert(Math.abs(y-(.16+(.8+h)*(x-.4)))<1e-10);
    }
    assert.equal(checkLabels(s).issues.length,0);
    assert(Buffer.byteLength(r.svg({h}))<120000);
  }
});
