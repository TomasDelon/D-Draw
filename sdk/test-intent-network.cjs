const test=require('node:test'),assert=require('node:assert/strict');
const sdk=require('./index.cjs'), fixtures=require('./examples/verification/networks.json');
test('network fixtures expose their authored objects through inspection',()=>{
 for(const source of Object.values(fixtures)) assert.ok(sdk.inspectDrawing(source).objects.length);
 assert.equal(sdk.inspectDrawing(fixtures.Divider,{target:'C'}).object.kind,'site');
});
test('network local edits and rename preserve source and reject stale edits',()=>{
 const s=fixtures.Divider, hash=sdk.inspectDrawing(s).sourceHash;
 const edited=sdk.editDrawing(s,{op:'set-argument',target:'resistor2',index:2,value:1000,sourceHash:hash});
 assert.match(edited,/resistor\(C,D,1000\)/);
 assert.throws(()=>sdk.editDrawing(edited,{op:'rename',target:'C',id:'X',sourceHash:hash}),{code:'INTENT_STALE'});
 const renamed=sdk.editDrawing(s,{op:'rename',target:'C',id:'X'});
 assert.match(renamed,/probe\(X\)/); assert.ok(sdk.inspectDrawing(renamed,{target:'X'}));
});
test('network revisions recover, undo and detect stale revision IDs',()=>{
 for(const source of [fixtures.Route,fixtures.Divider]){
  const base=sdk.createRevision(source,{format:'interactive-svg'});
  const embedded=sdk.shareRevision(base.manifest,base.artifact);
  const target=source===fixtures.Route?'A':'C', id=source===fixtures.Route?'X':'Z';
  const next=sdk.reviseDrawing(embedded,{op:'rename',target,id},base.manifest.revisionId);
  assert.equal(sdk.recoverRevision(sdk.shareRevision(next.manifest,next.artifact)).manifest.source.input,next.manifest.source.input);
  assert.deepEqual(sdk.undoDrawing(next.manifest,base.manifest),base);
  assert.throws(()=>sdk.reviseDrawing(next.manifest,{op:'rename',target:id,id:'Y'},base.manifest.revisionId),{code:'INTENT_STALE'});
 }
});
test('a generated bond can become an explicit order and the formula survives undo',()=>{
 const s=fixtures.Ring
 const out=sdk.editDrawing(s,{op:'set-argument',target:'bond:C2:C3',index:2,value:2})
 assert.equal(sdk.sampleDrawing(out,0).observations.bonds.find(b=>b.id==='C2:C3').order,2)
 assert.equal(out,s+';bond(C2,C3,2)')
})
test('setting the label of an unstyled node leaves topology and word untouched',()=>{
 const s=fixtures.Parity
 const out=sdk.editDrawing(s,{op:'set-argument',target:'E',index:0,value:'"E;0"'})
 assert.deepEqual(sdk.sampleDrawing(out,0).observations.walk,sdk.sampleDrawing(s,0).observations.walk)
 assert.match(out,/node\(E,"E;0"\)/)
 assert.throws(()=>sdk.editDrawing(s,{op:'set-argument',target:'E',index:0,value:'"E");layer(Y);node(Y,"bad"'}))
})
test('all eight initial studies support a local edit, portable recovery and undo',()=>{
 const changes={Parity:['E',0,'"q0"'],Route:['A--B',0,'"2"'],Forces:['B',1,3],Truss:['load1',2,-9],Divider:['resistor2',2,1000],Ring:['bond:C2:C3',2,2],Carbonyl:['O',1,1.2],Bridge:['load2',2,-4]}
 for(const [k,s] of Object.entries(fixtures)){
  const [target,index,value]=changes[k]
  const base=sdk.createRevision(s,{format:'interactive-svg'})
  const next=sdk.reviseDrawing(base.manifest,{op:'set-argument',target,index,value},base.manifest.revisionId)
  assert.notEqual(next.artifact,base.artifact,k)
  assert.equal(sdk.recoverRevision(sdk.shareRevision(next.manifest,next.artifact)).manifest.source.input,next.manifest.source.input)
  assert.deepEqual(sdk.undoDrawing(next.manifest,base.manifest),base)
 }
})
test('detailed inventories reference only their own IDs and expose edit fields',()=>{
 for(const s of Object.values(fixtures)){
  const {objects}=sdk.inspectDrawing(s,{details:true})
  const ids=new Set(objects.map(o=>o.id))
  assert.equal(ids.size,objects.length)
  assert.ok(objects.some(o=>o.parents.length))
  assert.ok(objects.every(o=>o.parents.every(p=>ids.has(p))))
  assert.ok(objects.some(o=>o.editable))
 }
 const s='graph();layer(A);layer(B);A--B'
 assert.deepEqual(sdk.inspectDrawing(s,{target:'A--B'}).object.parents,['A','B'])
 assert.throws(()=>sdk.editDrawing(fixtures.Ring,{op:'rename',target:'N',id:'O'}),/element/)
})
test('graph rename changes reference tokens only and leaves annotation, roles and route hints intact',()=>{
 const s='graph();id(primary);layer(primary);layer(B);node(primary,"primary",primary);x:primary->B("primary",primary);pin(x,.4,left,4);arrange(primary)'
 assert.equal(sdk.editDrawing(s,{op:'rename',target:'primary',id:'Q'}),'graph();id(primary);layer(Q);layer(B);node(Q,"primary",primary);x:Q->B("primary",primary);pin(x,.4,left,4);arrange(Q)')
 const inventory=sdk.inspectDrawing(s,{details:true}).objects
 assert.ok(!inventory.some(o=>o.kind==='pin'))
})
test('regular expression states identify their source instead of suggesting a vertex rename',()=>{
 const s='graph();regex("ab+");alphabet("ab");nfa("ab");subsets()'
 const info=sdk.inspectDrawing(s,{details:true}).objects
 assert.ok(info.filter(o=>o.kind==='node').every(o=>o.generated&&!o.rename&&!o.editable))
 assert.equal(sdk.editDrawing(s,{op:'set-argument',target:'regex',index:0,value:'"ab?"'}),s.replace('ab+','ab?'))
})
test('the same selected atom pair survives bond reordering, in all three views and source edits',()=>{
 const s=require('./examples/verification/connected.json').molecule
 const swapped=s.replace('bond(N1,C1,2);bond(C2,C3,2)','bond(C2,C3,2);bond(N1,C1,2)')
 assert.notEqual(s,swapped)
 const target='bond:C1:N1'
 for(const source of [s,swapped]){
  const bond=sdk.inspectDrawing(source,{target}).object
  assert.equal(bond.id,target)
  assert.deepEqual(bond.parents,['N1','C1'])
  assert.ok(sdk.inspectDrawing(source).objects.some(o=>o.id===target))
  assert.equal((sdk.createRevision(source,{format:'interactive-svg'}).artifact.match(/data-key="bond:C1:N1"/g)||[]).length,3)
  assert.equal(sdk.editDrawing(source,{op:'set-argument',target,index:2,value:1}),source.replace('bond(N1,C1,2)','bond(N1,C1,1)'))
 }
 assert.equal(sdk.inspectDrawing(s,{target:'bond1'}).object.id,target)
})
test('named handles and parallel routes remain identifiable across declaration reordering',()=>{
 const s=require('./test-independent.cjs')
 const graph='graph();layer(A);layer(B);x:A->B("x");y:A->B("y")'
 for(const [initial,reordered,ids] of [
  [s,s.replace('P=polarPoint(O,r,a);Q=polarPoint(O,4,a)','Q=polarPoint(O,4,a);P=polarPoint(O,r,a)'),['P','Q']],
  [graph,graph.replace('x:A->B("x");y:A->B("y")','y:A->B("y");x:A->B("x")'),['x','y']]
 ]){
  assert.notEqual(initial,reordered)
  for(const target of ids){
   const object=source=>sdk.inspectDrawing(source,{target}).object
   assert.deepEqual(object(initial),object(reordered))
   if(initial===s)assert.equal(object(initial).editable,true)
  }
 }
})
