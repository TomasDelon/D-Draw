const test=require('node:test'),assert=require('node:assert/strict'),sdk=require('./index.cjs')
const sample=(s,t=1)=>sdk.sampleDrawing(s,t).observations
const parity='graph();layout(compact);layer(E);layer(O);initial(E);final(E);E->E("0");O->O("0");E->O("1");O->E("1");'
test('a deterministic run consumes one symbol per transition',()=>{
 const s=parity+'run("101")'
 assert.deepEqual(sample(s).walk.vertices,['E','O','O','E'])
 assert.equal(sample(s,.5).active,'O')
 assert.equal(sample(s).walk.accepted,true)
 assert.equal(sample(parity+'run("10")').walk.accepted,false)
 assert.equal(sample(parity+'run("")').walk.accepted,true)
 assert.throws(()=>sample(parity+'run("2")'),/transition/)
 assert.throws(()=>sample(parity+'bad:E->O("0");run("0")'),/ambiguous/)
})
const route='graph();layer(A);layer(B,C);layer(D);A--B("4");A--C("1");C->B("1");B->D("2");C->D("8");shortest(A,D)'
test('minimum cost respects direction, weights and parallel edge identity',()=>{
 assert.deepEqual(sample(route).walk.vertices,['A','C','B','D'])
 assert.equal(sample(route).walk.cost,4)
 assert.throws(()=>sample(route.replace('A,D','D,A')),/unreachable/)
 assert.throws(()=>sample(route.replace('"4"','"-1"')),/weight/)
 assert.equal(sample(route.replace('shortest','fast:A->D("1");shortest')).walk.edges[0],'fast')
})
function portable(source){
 for(const format of ['static-svg','animated-svg','interactive-svg']){
  const r=sdk.createRevision(source,{format})
  const doc=sdk.shareRevision(r.manifest,r.artifact)
  assert.equal(sdk.recoverRevision(doc).manifest.source.input,source)
  if(format==='animated-svg'){
   assert.match(r.artifact,/repeatCount="indefinite"/)
   assert.doesNotMatch(r.artifact,/<script/)
  }
  if(format==='interactive-svg')assert.match(r.artifact,/<script/)
 }
}
test('walks render a visible final state and export editable playback',()=>{
 for(const src of [parity+'run("101")',route]){
  portable(src)
  assert.match(sdk.createRevision(src,{format:'static-svg'}).artifact,/data-step="3"/)
 }
})
const co2='molecule();O1(-1,0);C(0,0);O2(1,0);bond(O1,C,2);bond(C,O2,2)'
test('a molecule retains atom identity, bond order and geometry',()=>{
 const o=sample(co2)
 assert.deepEqual(o.bonds.map(b=>b.order),[2,2])
 assert.deepEqual(o.sites.map(p=>p.symbol),['O','C','O'])
 assert.throws(()=>sample(co2+';bond(C,O1)'),/Duplicate/)
 assert.throws(()=>sample(co2.replace('O2,2','O2,4')),/order/)
 portable(co2)
})
const divider='circuit();A(0,2);B(2,2);C(2,1);D(2,0);E(0,0);source(A,E,9);wire(A,B);resistor(B,C,1000);resistor(C,D,2000);wire(D,E);values()'
test('a voltage divider recomputes when a resistor changes',()=>{
 const o=sample(divider)
 assert.ok(Math.abs(o.voltage.C-6)<1e-12)
 assert.ok(Math.abs(o.components[2].current-.003)<1e-12)
 assert.ok(Math.abs(sample(divider.replace('2000','1000')).voltage.C-4.5)<1e-12)
 assert.throws(()=>sample(divider+';wire(B,D)'),/short/)
 assert.throws(()=>sample(divider+';F(1,1)'),/floating/)
 portable(divider)
})
const bridge='truss();A(0,0);B(6,0);C(3,4);pin(A);roller(B);bar(A,C);bar(B,C);bar(A,B);load(C,0,-8)'
test('a pin and roller balance a triangular truss in both axes',()=>{
 const o=sample(bridge)
 assert.deepEqual(o.reactions,{A:[0,4],B:[0,4]})
 assert.deepEqual(o.members.map(m=>m.force),[-5,-5,3])
 const edited=sample(bridge.replace('0,-8','6,-8'))
 assert.equal(edited.reactions.A[0],-6)
 assert.equal(edited.reactions.B[1],8)
 assert.throws(()=>sample(bridge.replace('3,4','3,0')),/unstable/)
 assert.throws(()=>sample(bridge.replace('bar(A,B);','')),/determinate/)
 portable(bridge)
})
const forces='t=drag(1,-2,2);O=dot(0,0);A=dot(3,0);B=dot(t,2);F=vector(O,A);G=vector(O,B);R=resultant(O,F,G);P=tip(R);H=segment(A,P);K=segment(B,P);handle(B);show(F,G,R.focus,B,H.auxiliary,K.auxiliary)'
test('a moving resultant closes the parallelogram and preserves the net moment',()=>{
 for(const t of [0,.25,.5]){
  const o=sample(forces,t).objects
  assert.deepEqual(o.P.points[0],[1+8*t,2,0])
  assert.deepEqual(o.R.moment,[0,0,0])
 }
 const couple='model();O=dot(0,0);A=dot(1,0);B=dot(0,1);C=dot(1,-1);F=vector(O,B);G=vector(A,C);R=resultant(O,F,G);show(F,G,R)'
 assert.deepEqual(sample(couple).objects.R.moment,[0,0,-1])
 assert.equal(sample(couple).objects.R.lines.length,0)
 portable(forces)
})
test('a regular ring supports indexed atoms and explicit multiple bonds',()=>{
 const s='molecule();ring(C1,C2,C3,C4,C5,C6);bond(C1,C2,2);bond(C3,C4,2);bond(C5,C6,2)'
 const o=sample(s)
 assert.equal(o.bonds.length,6)
 assert.equal(o.bonds.filter(p=>p.order===2).length,3)
 for(const p of o.sites)assert.ok(Math.abs(Math.hypot(p.x,p.y)-1)<1e-10)
 portable(s)
})
test('interactive graphs and schematics include shared camera gestures',()=>{
 for(const s of [route,divider,parity])assert.match(sdk.createRevision(s,{format:'interactive-svg'}).artifact,/dblclick/)
})
test('skeletal carbon rings keep labeled heteroatoms and omit carbon symbols',()=>{
 const s='molecule();ring(N,C2,C3,C4,C5,C6);bond(N,C2,2);bond(C3,C4,2);bond(C5,C6,2);skeletal()'
 const svg=sdk.createRevision(s,{format:'static-svg'}).artifact
 assert.match(svg,/>N<\/text>/)
 assert.doesNotMatch(svg,/>C<\/text>/)
 assert.equal(sample(s).sites.length,6)
})
test('a voltage probe reports the solved potential and tracks a source edit',()=>{
 const draw=s=>sdk.createRevision(s,{format:'static-svg'}).artifact
 assert.doesNotMatch(draw(divider),/>6 V</)
 assert.match(draw(divider+';probe(C)'),/>6 V</)
 assert.match(draw(divider.replace(',9)',',12)')+';probe(C)'),/>8 V</)
 assert.throws(()=>sample(divider+';probe(M)'),/Unknown site/)
})

test('crossing wires retain independent buses and one visible interruption after rerouting',()=>{
 const source='circuit();A(-2,0);B(2,0);C(0,-2);D(0,2);wire(A,B);wire(C,D);source(A,C,9);resistor(B,D,1000)'
 for(const s of [source,source.replace('D(0','D(1'),source.replace('D(0,2)','D(2,-2)')]){
  const {svg,observations:o}=require('./index.cjs').sampleDrawing(s,1)
  assert.deepEqual(o.voltage,{A:9,B:9,C:0,D:0})
  assert.equal(o.components[3].current,.009)
  assert.equal((svg.match(/data-wire-gap=/g)||[]).length,s.includes('D(2,-2)')?0:1)
 }
})
