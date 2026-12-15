const assert = require('node:assert/strict');
const layout = require('./model-layout.cjs');
const point = (id,x,y) => ({tag:'circle',attrs:{'data-object':id,cx:x,cy:y,r:4}});
const label = (id,x,y,text=id) => ({tag:'text',attrs:{'data-object':id,x,y,'font-size':17,'text-anchor':'middle','dominant-baseline':'central'},text});
const state={};
const input=[point('a',100,100),point('b',102,100),{tag:'path',attrs:{'data-object':'line',d:'M50 110L150 110'}},label('a',105,100),label('b',107,100)];
const result=layout(input,200,state);
assert.equal(result.length,input.length);
assert.deepEqual(input[3],label('a',105,100));
assert.equal(result[3].attrs['data-object'],'a');
assert.notDeepEqual([result[3].attrs.x,result[3].attrs.y],[result[4].attrs.x,result[4].attrs.y]);
assert.ok(result[3].attrs.y<100);
const moved=layout([point('a',101,101),label('a',106,101)],200,state);
assert.equal(moved[1].attrs.x-result[3].attrs.x,1);
assert.equal(moved[1].attrs.y-result[3].attrs.y,1);
const edge=layout([point('e',2,2),label('e',2,2)],200,{}).at(-1);
assert.ok(edge.attrs.x>=5 && edge.attrs.y>=9);
const unchanged={tag:'rect',attrs:{x:1}};
assert.equal(layout([unchanged],200)[0],unchanged);
console.log('model layout tests passed');
const moving={}
layout([point('P',80,70),label('P',80,70)],200,moving)
const before={...Object.values(moving)[0]}
layout([point('P',80,70),point('Q',80+before.dx,70+before.dy),label('P',80,70)],200,moving)
const after=Object.values(moving)[0]
assert.ok(Math.hypot(after.dx-before.dx,after.dy-before.dy)<=4.001)
