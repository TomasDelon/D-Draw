'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {compileProgram}=require('./index.cjs')
test('an indirect load and a backward branch sum shared memory without changing the instructions',()=>{
 for(const data of ['2,4,7','-2,0,1']){
  const run=compileProgram(`program()
 T=execute(32)
  memory(${data},0)
  A=thread()
   set(i,0)
   set(s,0)
   label(loop)
   read(v,i)
   set(s,s+v)
   set(i,i+1)
   branch(i<3,loop)
   write(3,s)
  end()
 end()
 observe(result,last(T.memory.m3))
 observe(address,T.address)
 observe(pc,T.A.pc)
 observe(halted,T.halted)`)
  const result=run(0)
  assert.equal(result.result,data[0]==='-'?-1:13)
  assert.deepEqual(result.address.filter(i=>i>=0),[0,1,2,3])
  assert.equal(result.halted,1)
  assert.equal(result.pc.at(-1),7)
 }
})
test('round robin exposes a lost update, mutual exclusion and circular wait',()=>{
 const run=(a,b=a)=>compileProgram(`program()
 T=execute(24)
 memory(0)
 A=thread()
 ${a}
 end()
 B=thread()
 ${b}
 end()
 end()
 observe(total,last(T.memory.m0))
 observe(actor,T.actor)
 observe(deadlock,T.deadlock)
 observe(halted,T.halted)`)(0)
 const add='read(x,0);set(x,x+1);write(0,x)'
 const race=run(add)
 assert.equal(race.total,1)
 assert.deepEqual(race.actor,[-1,0,1,0,1,0,1])
 const safe=run('lock(M);'+add+';unlock(M)')
 assert.equal(safe.total,2)
 assert.equal(safe.halted,1)
 const stuck=run('lock(X);lock(Y)','lock(Y);lock(X)')
 assert.equal(stuck.deadlock,1)
 assert.equal(stuck.halted,0)
})
test('ordered trees preserve insertion identities through all four forms of AVL rotation',()=>{
 for(const data of ['1,2,3','3,2,1','1,3,2','3,1,2']){
  const run=compileProgram(`program()
 keys=list(${data})
 T=searchTree(keys,1)
 B=searchTree(keys,0)
 observe(root,last(T.root))
 observe(parent,T.parent)
 observe(depth,T.depth)
 observe(height,B.height)
 observe(rotations,T.rotations)`)
  const result=run(0),keys=data.split(',').map(Number)
  assert.equal(keys[result.root],2)
  assert.deepEqual(result.parent.slice(-3),keys.map(k=>k===2?-1:result.root))
  assert.deepEqual(result.depth.slice(-3),keys.map(k=>k===2?0:1))
  assert.deepEqual(result.height,[1,2,3])
  assert.equal(result.rotations.at(-1),keys[1]===2?1:2)
 }
})
test('a budget stop is different from a deadlock, with invalid reads and unlocks diagnosed',()=>{
 const run=body=>compileProgram('program();T=execute(7);memory(0);A=thread();'+body+';end();end();observe(limit,T.limited);observe(stuck,T.deadlock)')(0)
 assert.deepEqual(run('label(again);branch(1,again)'),{limit:1,stuck:0})
 assert.throws(()=>run('read(x,1)'),/address/)
 assert.throws(()=>run('unlock(X)'),/ownership/)
 assert.throws(()=>run('branch(0,missing)'),/label/)
})
test('AVL height and ordering hold after every insertion of a shuffled sequence',()=>{
 const keys=[9,2,7,5,8,3,11,0,14,12,4,10,6,13,1],n=keys.length
 const {parents}=compileProgram('program();T=searchTree(list('+keys+'),1);observe(parents,T.parent)')(0)
 for(let row=0;row<n;row++){
  const p=parents.slice(n*row,n*row+row+1),seen=new Set()
  function verify(i,min,max){
   assert(!seen.has(i));seen.add(i)
   const k=keys[i]
   assert(min<k&&k<max)
   const kids=keys.map((_,j)=>j).filter(j=>p[j]===i)
   assert(kids.length<=2)
   let left=0,right=0
   for(const j of kids)if(keys[j]<k)left=verify(j,min,k);else right=verify(j,k,max)
   assert(Math.abs(left-right)<=1)
   return 1+Math.max(left,right)
  }
  verify(p.indexOf(-1),-Infinity,Infinity)
  assert.equal(seen.size,row+1)
 }
})
