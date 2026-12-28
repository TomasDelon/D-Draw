'use strict'
// A machine block borrows graph syntax and execution unchanged. Only the
// requested column values survive lowering into the numeric scene program.
module.exports=function machineColumns(source){
 const {nodes,edges,walk,query,trace}=require('./graph.cjs').parseGraph('graph();'+source)
 if(!walk||typeof walk.word!=='string'||query.algorithm&&!['nfa','stack','tape','timed','counter'].includes(query.algorithm))
  throw TypeError('Expected run, nfa, stack, tape, timed or counter in machine()')
 if(query.algorithm!=='tape'&&!trace)
  require('./graph-trace.cjs').prepare(walk)
 const {steps}=walk
 const flags=(items,key)=>new Map(items.filter(e=>/^[A-Za-z]\w*$/.test(e.id))
  .map(({id})=>[id,steps.map(s=>Number(s[key].includes(id)))]))
 // Positions in a word and rows in an execution are different axes.
 // Absent letters share an all-zero column. Never treat a symbol as code.
 const input=[...walk.word],letters=new Map(),absent=input.map(()=>0)
 for(const symbol of 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'){
  letters.set(/[0-9]/.test(symbol)?'d'+symbol:symbol,input.includes(symbol)?input.map(c=>Number(c===symbol)):absent)
 }
 const table=new Map([
  ['length',input.length],['letters',letters],
  ['count',steps.length],
  ['accepted',walk.accepted==null?-1:Number(walk.accepted)],
  ['active',flags(nodes,'states')],
  ['used',flags(edges,'edges')],
  ['blocked',steps.map(s=>Number(s.kind==='blocked'))]
 ])
 for(const field of ['cursor','counter','time','clock','head']){
  if(steps.every(s=>Number.isFinite(s[field])))table.set(field,steps.map(s=>s[field]))
 }
 if(table.has('cursor')&&query.algorithm!=='tape')
  table.set('unread',steps.map(s=>input.length-s.cursor))
 if(steps[0].stack!==undefined)table.set('height',steps.map(s=>s.stack.length))
 if(['timed','counter'].includes(query.algorithm)){
  const {transition}=require('./graph-guarded.cjs')
  const guards=new Map()
  for(const edge of edges)if(edge.guard!==undefined){
   const {bounds}=transition(edge,query.algorithm==='timed')
   guards.set(edge.id,new Map(Object.entries(bounds)))
  }
  table.set('guard',guards)
 }
 return table
}
