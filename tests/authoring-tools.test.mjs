import test from 'node:test';
import assert from 'node:assert/strict';
import {lintTexInterpolations,sampleParameters,inspectRecipe} from '../checks/custom-recipe-check.mjs';
import {parameter,choice} from '../interactive/definition.mjs';

test('raw template interpolation catches cooked TeX escapes but accepts explicit escaping',()=>{
  const bad="const a = String.raw`m=1 ${true ? '[\\ell,m]' : '[m,h]'}`;";
  const good="const a = String.raw`m=1 ${true ? '[\\\\ell,m]' : '[m,h]'}`;";
  const nested="const a = String.raw`m=1 ${true ? String.raw`[\\ell,m]` : '[m,h]'}`;";
  assert.equal(lintTexInterpolations(bad).length,1);
  assert.equal(lintTexInterpolations(good).length,0);
  assert.equal(lintTexInterpolations(nested).length,0);
  assert.equal(lintTexInterpolations("const t=String.raw`\\theta`;").length,0);
  assert.equal(lintTexInterpolations("const t=String.raw`${'\\theta'}`;").length,1);
});
test('sampleParameters keeps discrete states and continuous off-grid values',()=>{
  const rows=sampleParameters({n:parameter('Step',0,0,6,1,'integer'),
    x:parameter('Position',0,-2,2,.1),color:choice('Color','red',['red','blue'])});
  assert.deepEqual([...new Set(rows.map(r=>r.n))].sort(),[0,1,2,3,4,5,6]);
  assert(rows.some(r=>r.x!==0&&r.x!==-2&&r.x!==2));
  assert(rows.some(r=>r.n===6&&r.x===2&&r.color==='blue'));
});
test('preflight catches the actual first-submission TeX defect',async()=>{
  const r=await inspectRecipe(new URL('../examples/benchmark-bisection.mjs',import.meta.url));
  assert.equal(r.sampleErrors.length,0);assert.equal(r.labelIssues.length,0);
  assert.equal(r.lint.length,1);assert.equal(r.passed,false);
});
test('preflight accepts a corrected bisection recipe',async()=>{
  const r=await inspectRecipe(new URL('../examples/custom-bisection.mjs',import.meta.url));
  assert.equal(r.lint.length,0);assert.equal(r.passed,true);
  assert.equal(r.themeRenders,14);
});
