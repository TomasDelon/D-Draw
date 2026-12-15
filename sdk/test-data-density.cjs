'use strict';
const assert = require('node:assert/strict');
const { parseData, dataRenderer } = require('./data-figure.cjs');
const { generateDiagram } = require('./index.cjs');
const render = source => dataRenderer(parseData(source)).sample();
const base = 'data();histogram();x("x","",-3,3);bins(-3,-1,0,1,3);values(-2,-.5,0,.4,2,null)'.replaceAll('-.5','-0.5').replaceAll(',.4',',0.4');
for (const [mean, sd] of [[0, 1], [1, 0.5]]) {
  const source = `${base};density();normal(${mean},${sd})`;
  const { observations: a, svg } = render(source);
  assert.deepEqual(a.counts, [1,1,2,1]);
  assert.deepEqual(a.densities, [0.1,0.2,0.4,0.1]);
  assert.equal(a.densities.reduce((s,h,i)=>s+h*[2,1,1,2][i],0),1);
  assert.deepEqual(a.normal,{mean,deviation:sd});
  assert.match(svg, /aria-label="Normal density"/);
  assert.match(generateDiagram(source,{format:'static-svg'}).svg, /Normal density/);
}
assert.throws(()=>parseData(base+';normal(0,1)'), /density mode/);
assert.throws(()=>parseData(base+';density();normal(0,0)'), /positive/);
assert.throws(()=>parseData(base.replace('values(-2,-0.5,0,0.4,2,null)','values(null)')+';density()'), /numeric observation/);
const scatter = 'data();scatter();x("x","",0,3);y("y","",0,6);row(0,4);row(1,2);row(2,0);fit("least-squares")';
assert.match(generateDiagram(scatter+';equation()',{format:'static-svg'}).svg, /ŷ = 4.00 − 2.00x/);
assert.doesNotMatch(render(scatter).svg, /ŷ =/);
assert.throws(()=>parseData(scatter.replace(';fit("least-squares")',';equation()')), /requires/);
console.log('data density and equation tests passed');
