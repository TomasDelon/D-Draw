import test from 'node:test';
import assert from 'node:assert/strict';
import {compileRecipe} from '../interactive/custom.mjs';
import {customProvider} from '../interactive/definition.mjs';
import {handlePatch} from '../interactive/handles.mjs';
import {svg} from '../render.mjs';
import triangle,{area} from '../examples/custom-triangle-area.mjs';
import affine,{projection} from '../examples/custom-affine-projection.mjs';
import signed,{integral} from '../examples/custom-signed-integral.mjs';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10);
test('triangle area depends on height, not horizontal apex position',()=>{
  const provider=customProvider(triangle);
  for(const x of [-1.5,0,1.5])for(const h of [.8,2,3.2]){
    const s=provider.recipe(triangle.id,{x,h});
    const apex=s.handles[0];
    near((246-apex.at[1])/58,h);
    near((apex.at[0]-260)/58,x);
    assert.deepEqual(handlePatch(apex,apex.at,triangle.props),{x,h});
    assert.equal(s.children.find(n=>n.kind==='math').tex,'S=\\frac{4h}{2}='+area(h).toFixed(2));
  }
});
test('affine projection has orthogonal residual and reconstructs its input',()=>{
  for(const x of [-2,0,2])for(const y of [.9,1.5,1.8])for(const theta of [-.3,0,.3]){
    const {q,u,residual:r}=projection([x,y],theta);
    near(q[0]+r[0],x);near(q[1]+r[1],y);
    near(r[0]*u[0]+r[1]*u[1],0);
    near(q[0]*u[1]-(q[1]+.6)*u[0],0);
    const s=customProvider(affine).recipe(affine.id,{x,y,theta});
    assert.deepEqual(handlePatch(s.handles[0],s.handles[0].at,affine.props),{x,y});
    assert.deepEqual(handlePatch(s.handles[1],s.handles[1].at,affine.props),{theta});
  }
});
test('signed integral balances at symmetric bounds',()=>{
  for(const a of [-2.5,-1.5,-.25])for(const b of [.25,1.5,2.5]){
    const s=customProvider(signed).recipe(signed.id,{a,b});
    near(integral(a,b),b*b/2-a*a/2);
    for(const [i,key] of ['a','b'].entries())assert.deepEqual(handlePatch(s.handles[i],s.handles[i].at,signed.props),{[key]:{a,b}[key]});
    assert.equal(s.children.find(n=>n.kind==='math').tex,'\\int_{a}^{b}x\\,dx'+(Math.abs(Number(integral(a,b).toFixed(3))-integral(a,b))<1e-12?'=':'\\approx')+integral(a,b).toFixed(3));
  }
  assert.equal(integral(-2,2),0);
});
for(const [file,def] of [['custom-triangle-area',triangle],['custom-affine-projection',affine],['custom-signed-integral',signed]]){
  test(file+' compiles without catalog registration and keeps the original poster',async()=>{
    const r=await compileRecipe(new URL('../examples/'+file+'.mjs',import.meta.url));
    assert.equal(r.describe().id,def.id);
    for(const theme of ['light','dark']){
      const scene=r.scene({},{theme}),xml=r.svg({},{theme});
      assert(xml.includes(svg(scene,{theme,prefix:'poster'})));
      assert(!/NaN|Infinity|merror/.test(svg(scene,{theme})));
      assert(xml.startsWith('<svg '));
    }
    assert.throws(()=>r.svg({unknown:1}),RangeError);
    assert.doesNotMatch(r.sharedRuntime(),/catalog\.mjs|node:fs/);
  });
}
