const test=require('node:test'), assert=require('node:assert/strict'), sdk=require('./index.cjs');
const base='graph();layer(E);layer(O);node(E,"Even");node(O,"Odd");initial(E);final(E);z:E->E("0");a:E->O("1");b:O->O("0");c:O->E("1");';
test('table, cursor and trace follow the same run in public output',()=>{
 const source=base+'run("101");table()';
 for(let i=0;i<4;i++){
  const {svg,observations:o}=sdk.sampleDrawing(source,i/4);
  assert.equal(o.step,i); assert.equal(o.cursor,i);
  assert.equal(o.active,['E','O','O','E'][i]);
  assert.equal(o.transition?.edge,['a','b','c'][i-1]);
  assert.deepEqual(o.trace.map(x=>x.state),['E','O','O','E']);
  assert.deepEqual(o.table.rows[0].transitions.map(t=>t.to),['E','O']);
  assert.match(svg,new RegExp('id="graph-trace-'+i+'"'));
 }
 for(const format of ['static-svg','animated-svg','interactive-svg']){
  const svg=sdk.createRevision(source,{format}).artifact;
  assert.match(svg,/graph-input-0/); assert.match(svg,/graph-table-0-1/);
  assert.match(svg,/graph-trace-3/); assert.match(svg,/data-step="3"/);
 }
});
test('empty input has an initial state and no transition',()=>{
 const source=base+'run("");table()';
 const {svg,observations:o}=sdk.sampleDrawing(source,1);
 assert.equal(o.cursor,0); assert.equal(o.active,'E'); assert.equal(o.transition,null);
 assert.equal(o.walk.accepted,true); assert.equal(o.trace.length,1); assert.match(svg,/ε/);
 for(const format of ['static-svg','animated-svg','interactive-svg']) assert.match(sdk.createRevision(source,{format}).artifact,/graph-trace-0/);
 assert.throws(()=>sdk.sampleDrawing(base+'table()',0),/requires run/);
});
