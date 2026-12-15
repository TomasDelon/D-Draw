const assert=require('node:assert/strict');
const sdk=require('./index.cjs');
const faces=source=>(sdk.generateDiagram(source,{format:'static-svg'}).svg.match(/data-material="shaded"/g)||[]).length;
assert.equal(faces('surface(x*y).mesh(8,6).shaded'),48);
assert.equal(faces('surface(x*y).mesh(8,6).triangles.shaded'),96);
assert.equal(faces('sphere(1).mesh(16,8).triangles.shaded'),224);
assert.ok(faces('surface(x^2+y^2).mesh(4,4).adaptive(.02).shaded')>16);
assert.throws(()=>faces('surface(x*y).mesh(1000,1000)'),/mesh/);
assert.throws(()=>faces('sphere(1).adaptive(0)'),/tolerance/);
