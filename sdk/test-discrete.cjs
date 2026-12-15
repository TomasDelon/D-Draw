const sdk=require('./index.cjs')
const test=require('node:test'),assert=require('node:assert/strict')
const sample=op=>sdk.sampleDrawing('graph();'+op,0).observations
test('multiset, partition and symmetry classes enumerate once',()=>{
 for(const [op,size] of [['permutations("aabc")',12],['partitions(8)',22],['necklaces("aabb")',2],['bracelets("abcd")',3]]){
  const {collection:c}=sample(op)
  assert.equal(c.items.length,size)
  assert.equal(new Set(c.items.map(o=>o.label)).size,size)
  if(op.startsWith('partitions'))for(const item of c.items)assert.equal(item.parts.reduce((a,b)=>a+b),8)
 }
 assert.throws(()=>sample('permutations("abcdef")'),/64/)
})
test('dihedral actions include identity and inverses and obey orbit stabilizer',()=>{
 const {collection:c}=sample('bracelets("aabb")')
 let words=0
 for(const item of c.items){
  words+=item.orbit.length
  assert.ok(item.stabilizer.includes(0))
  assert.equal(item.orbit.length*item.stabilizer.length,8)
 }
 assert.equal(words,6)
 assert.deepEqual(c.action[0],[0,1,2,3])
 for(const p of c.action){
  for(const q of c.action)assert.ok(c.action.some(r=>r.every((x,i)=>x===q[p[i]])))
  const inv=p.map((_,i)=>p.indexOf(i))
  assert.ok(c.action.some(q=>q.every((x,i)=>x===inv[i])))
 }
})
test('factor leaves multiply back, and negative integers land on the correct residue',()=>{
 for(const n of [2,60,97,1024]){
  const o=sample('factor('+n+')')
  assert.equal(o.collection.primes.reduce((a,b)=>a*b),n)
  for(const p of o.collection.primes)for(let i=2;i*i<=p;i++)assert.notEqual(p%i,0)
 }
 const o=sample('residues(7,-2,5,12,8)')
 assert.deepEqual(o.collection.classes[5],[-2,5,12])
 assert.deepEqual(o.nodes.filter(n=>n.selected).map(n=>n.id),['r1','r5'])
})
test('generated nodes point back to the editable source and revisions recover it',()=>{
 const s='graph();factor(60)'
 const edited=sdk.editDrawing(s,{op:'set-argument',target:'factor',index:0,value:84})
 assert.equal(edited,'graph();factor(84)')
 const root=sdk.inspectDrawing(s,{details:true}).objects.find(o=>o.kind==='node')
 assert.deepEqual(root.parents,['factor'])
 assert.equal(root.rename,false)
 const r=sdk.createRevision(edited,{format:'interactive-svg'})
 assert.equal(sdk.recoverRevision(sdk.shareRevision(r.manifest,r.artifact)).manifest.source.input,edited)
})
test('the modular operation table identifies units and witnesses for zero divisors',()=>{
 for(const n of [5,6,8,11])for(const op of ['add','multiply']){
  const s='graph();residues('+n+');operation('+op+')'
  const {observations:o,svg}=sdk.sampleDrawing(s,0)
  const {units,zeroDivisors,field,table}=o.collection
  assert.equal(field,n===5||n===11)
  assert.equal(units.length+zeroDivisors.length,n-1)
  for(const [a,b] of units)assert.equal(a*b%n,1)
  for(const [a,b] of zeroDivisors)assert.ok(a*b>0&&a*b%n===0)
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)
   assert.equal(table[i][j],(op==='add'?i+j:i*j)%n)
  assert.equal((svg.match(/data-cell=/g)||[]).length,n*n)
 }
 assert.throws(()=>sample('factor(5);operation(add)'),/residues/)
})
