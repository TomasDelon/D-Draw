'use strict'
// Compile one recurrence body. The caller supplies the same expression reader
// used by a drawing. Slot 0 is the row index, then the state components, then
// the arithmetic registers. Negative slots read the enclosing lexical scope.
module.exports=function scan(row,outer,context){
 const {read,type,check,spend,step,store}=context
 const [index,count]=row.args
 check(row.id&&row.args.length===2&&/^[A-Za-z]\w*$/.test(index)&&!outer.has(index),'Use table=scan(index,count) with a fresh index')
 const n=read(count,outer)
 check(Number.isInteger(n)&&n>=1&&n<=4096,'Scan count must be a constant integer from 1 to 4096')
 const states=[],derived=[],names=new Set()
 for(const field of row.children){
  const key=field.id
  check(key&&!field.children&&!outer.has(key)&&key!==index&&!names.has(key),'Scan columns require distinct local names at line '+field.line)
  if(field.op==='state'){
   check(field.args.length===2,'Use state(initial,next) at line '+field.line)
   states.push(field)
  }else derived.push(field)
  names.add(key)
 }
 check(names.size&&states.length<=16,'A scan needs at least one column and at most 16 state columns')
 const evaluate=(field,expr,env)=>{
  try{
   const result=read(expr,env)
   check(['number','point'].includes(type(result)),'Expected a number or point')
   return result
  }catch(error){throw TypeError('Column '+field.id+' at line '+field.line+': '+error.message)}
 }
 const flatten=v=>type(v)==='point'?[v.get('x'),v.get('y')]:[v]
 const pair=(x,y)=>new Map([['x',x],['y',y]])
 const local=new Map(outer),body=[],captures=[],slots=new Map(),initial=[]
 let cursor=0
 const slot=()=>({local:cursor++,type:'number'})
 const ref=v=>{
  if(typeof v!=='object')return v
  if(v.local!==undefined)return {r:v.local}
  if(!slots.has(v))slots.set(v,-captures.push(v))
  return {r:slots.get(v)}
 }
 local.set(index,slot())
 for(const field of states){
  const v=evaluate(field,field.args[0],outer)
  initial.push(...flatten(v).map(ref))
  local.set(field.id,type(v)==='point'?pair(slot(),slot()):slot())
 }
 // Each expression is pure within a row. Reuse shared stage arithmetic,
 // including trigonometry, but never merge signed zero with positive zero.
 const known=new Map()
 const code=v=>typeof v==='object'?'r'+v.r:Object.is(v,-0)?'-0':v
 let split,next
 step((op,args)=>{
  const inputs=args.map(ref),key=op+':'+inputs.map(code).join(',')
  if(known.has(key))return known.get(key)
  const result=slot()
  body.push([op,inputs])
  known.set(key,result)
  return result
 },()=>{
  for(const field of derived)local.set(field.id,evaluate(field,field.expr,local))
  split=body.length
  next=states.flatMap(field=>{
   const value=evaluate(field,field.args[1],local)
   check(type(value)===type(local.get(field.id)),'Column '+field.id+' type changed')
   return flatten(value).map(ref)
  })
 })
 const output=[...names].flatMap(k=>flatten(local.get(k)).map(ref))
 const ticks=body.reduce((sum,[,args])=>sum+Math.max(1,args.length-1),0)
 spend(n*output.length,n*(ticks+output.length))
 const cell=store(captures,{n,initial,body,split,next,output})
 let offset=0
 const columns=new Map()
 for(const key of names){
  const point=type(local.get(key))==='point'
  columns.set(key,Array.from({length:n},(_,i)=>point?pair(cell(offset+i),cell(offset+n+i)):cell(offset+i)))
  offset+=point?2*n:n
 }
 return columns
}
