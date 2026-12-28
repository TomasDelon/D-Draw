'use strict'
// A register machine with shared integer memory. Row zero precedes execution.
module.exports=function execute(row,value,check,read,spend){
 const limit=value(row.args[0])
 check(Number.isInteger(limit)&&limit>=1&&limit<=2048,'Expected execute(1..2048)')
 const [init,...blocks]=row.children
 check(init?.op==='memory'&&!init.id&&init.args.length>=1&&init.args.length<=64,'Start execute with memory(initial values)')
 const mem=init.args.map(value)
 check(mem.every(Number.isSafeInteger),'Use integer memory')
 const memory=new Map(mem.map((x,i)=>['m'+i,[x]]))
 const address=[-1],actor=[-1],locks=new Map()
 const out=new Map([['memory',memory],['address',address],['actor',actor],['locks',locks]])
 const valid=s=>/^[A-Za-z]\w*$/.test(s)
 check(blocks.length>=1&&blocks.length<=8,'Use 1..8 threads')
 function thread({id,op,children}){
  check(!['count','halted','deadlock','limited'].includes(id),'Reserved thread name')
  check(id&&op==='thread'&&children&&!out.has(id),'Use A=thread()')
  const code=[],labels=new Map(),regs=new Map()
  for(const stmt of children){
   const {op,args:[a],args,line}=stmt
   const arity={label:1,read:2,write:2,set:2,branch:2,lock:1,unlock:1}
   check(!stmt.id&&Object.hasOwn(arity,op)&&args.length===arity[op],'Invalid instruction at '+line)
   if(op==='label'){
    check(valid(a)&&!labels.has(a),'Duplicate or invalid label at '+line)
    labels.set(a,code.length)
   }else{
    if(op==='read'||op==='set'){
     check(valid(a)&&a!=='pc','Invalid register at '+line)
     regs.set(a,0)
    }
    if(op==='lock'||op==='unlock'){
     check(valid(a),'Invalid mutex name at '+line)
     locks.set(a,[-1])
    }
    code.push(stmt)
   }
  }
  check(code.length>0&&code.length<=128&&regs.size<=32,'Use 1..128 instructions and at most 32 registers')
  for(const stmt of code)if(stmt.op==='branch')check(labels.has(stmt.args[1]),'Unknown label at '+stmt.line)
  const history=new Map([['pc',[0]],...Array.from(regs.keys(),k=>[k,[0]])])
  out.set(id,history)
  return {pc:0,code,regs,labels,history}
 }
 const threads=blocks.map(thread)
 spend((limit+1)*(threads.reduce((n,t)=>n+t.history.size,0)+mem.length+2+locks.size))
 const owner=k=>locks.get(k).at(-1)
 function runnable(t){
  const next=t.code[t.pc]
  return next&&(next.op!=='lock'||owner(next.args[0])===-1)
 }
 let index=0
 while(address.length<=limit){
  if(!threads.some(runnable))break
  while(!runnable(threads[index]))index=(index+1)%threads.length
  const current=threads[index],{code,regs,labels}=current
  const {op,args:[a,b],line}=code[current.pc++]
  const number=expr=>{
   const n=read(expr,regs)
   check(Number.isSafeInteger(n),'Expected safe integer at '+line)
   return n
  }
  let cell=-1
  for(const [key,trace] of locks){
   let id=owner(key)
   if(key===a&&op==='lock')id=index
   if(key===a&&op==='unlock'){
    check(id===index,'Unlock without ownership at '+line)
    id=-1
   }
   trace.push(id)
  }
  if(op==='set')regs.set(a,number(b))
  else if(op==='branch'){if(number(a))current.pc=labels.get(b)}
  else if(op==='read'||op==='write'){
   cell=number(op==='read'?b:a)
   check(cell>=0&&cell<mem.length,'Invalid memory address at '+line)
   if(op==='read')regs.set(a,mem[cell])
   else mem[cell]=number(b)
  }
  address.push(cell)
  actor.push(index)
  index=(index+1)%threads.length
  for(const t of threads){
   t.history.get('pc').push(t.pc)
   for(const [k,v] of t.regs)t.history.get(k).push(v)
  }
  mem.forEach((v,i)=>memory.get('m'+i).push(v))
 }
 out.set('count',address.length)
 const halted=threads.every(t=>t.pc===t.code.length)
 out.set('halted',Number(halted))
 out.set('limited',Number(threads.some(runnable)))
 out.set('deadlock',Number(!halted&&!threads.some(runnable)))
 return out
}
