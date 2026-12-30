'use strict'
// First-order monotypes. Lower-case letters with an optional index stand for
// variables. Sharing is preserved until printing, where expansion is bounded.
const variable=t=>typeof t==='string'&&/^[a-z]\d*$/.test(t)
function parse(token){
 const raw=JSON.parse(token)
 if(typeof raw!=='string'||raw.length>100)throw SyntaxError('Quote a type of at most 100 characters')
 const ts=raw.match(/->|[A-Za-z]+\d*|\S/g)||[]
 let i=0
 function atom(){
  const t=ts[i++]
  if(t==='('){
   const expr=arrow()
   if(ts[i++]!==')')throw SyntaxError('Close the type expression')
   return expr
  }
  if(!t||!/^([A-Za-z]+\d*)$/.test(t))throw SyntaxError('Expected a type name')
  return t
 }
 function product(){
  let t=atom()
  while(ts[i]==='*'){i++;t=['*',t,atom()]}
  return t
 }
 function arrow(){
  const t=product()
  if(ts[i]!=='->')return t
  i++
  return ['->',t,arrow()]
 }
 const term=arrow()
 if(i!==ts.length)throw SyntaxError('Expected -> or * between types')
 return term
}
function solve(source){
 const {graphCommands,readArgs}=require('./graph.cjs')
 const commands=graphCommands(source)
 if(commands.pop()!=='unify()'||!commands.length||commands.length>24)throw SyntaxError('Use 1 to 24 constraints before unify()')
 const queue=commands.map(c=>{
  const [origin,l,r,...rest]=readArgs(/^constraint\((.*)\)$/.exec(c)?.[1])
  if(!origin||!/^[A-Za-z][A-Za-z0-9]{0,11}$/.test(origin)||!r||rest.length)throw SyntaxError('Use constraint(App,"a -> b","int -> c")')
  return {origin,l:parse(l),r:parse(r)}
 })
 const bindings=new Map(),steps=[]
 function deref(t){
  while(bindings.has(t))t=bindings.get(t)
  return t
 }
 function label(t){
  let budget=60
  function visit(t,parent=0){
   if(--budget<0)throw RangeError('Expanded type exceeds 60 nodes')
   t=deref(t)
   if(typeof t==='string')return t
   const [op,l,r]=t,p=op==='*'?2:1
   const s=visit(l,p+(p===1))+' '+op+' '+visit(r,p+(p===2))
   return p<parent?'('+s+')':s
  }
  return visit(t)
 }
 while(queue.length){
  if(steps.length>=48)throw RangeError('Split the proof after 48 steps')
  const {origin,l,r}=queue.shift()
  let a=deref(l),b=deref(r)
  if(!variable(a)&&variable(b))[a,b]=[b,a]
  const step={origin,left:label(a),right:label(b)}
  steps.push(step)
  if(step.left===step.right)step.action='equal'
  else if(variable(a)){
   if(step.right.split(/[^A-Za-z0-9]+/).includes(a)){step.action='occurs';break}
   step.action='bind'
   bindings.set(a,b)
  }else if(Array.isArray(a)&&Array.isArray(b)&&a[0]===b[0]){
   step.action='split'
   queue.unshift(...[1,2].map(i=>({origin,l:a[i],r:b[i]})))
  }else{step.action='clash';break}
 }
 const end=steps.at(-1).action
 const status=['occurs','clash'].includes(end)?end:'solved'
 return {status,steps,substitution:status==='solved'?Object.fromEntries([...bindings.keys()].map(k=>[k,label(k)])):null}
}
function transform(source){
 const unification=solve(source)
 const tex=s=>s.replace(/[A-Za-z]+\d*/g,t=>variable(t)?t.replace(/(\d+)/,'_{$1}'):'\\mathrm{'+t+'}').replaceAll('->','\\to ').replaceAll('*','\\times ')
 const rows=unification.steps.map(({origin,left,right,action})=>[
  ['\\mathrm{'+origin+'}'],[tex(left)+(action==='bind'?'\\mapsto ':'\\doteq ')+tex(right)],
  ['\\mathrm{'+action+'}',['occurs','clash'].includes(action)?'#ffc078':'#79d8be']
 ])
 return {source:require('./tex-table.cjs').table(['\\mathrm{Rule}','\\mathrm{Constraint}','\\mathrm{Step}'],rows,true),observations:{unification}}
}
module.exports={transform}
