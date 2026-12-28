'use strict'
// Topologically sorted registers with a separate schedule for the clock.
// A scan occupies one register. Tables and literal columns are shared by all
// their users. Looking up an interpolated value reads at most two samples.
module.exports=function kernel(code,controls,ops){
 const regs=[0],dynamic=new Set([0]),all=[],clock=[]
 const read=v=>typeof v!=='object'?v:v.cell===undefined?regs[v.r]:regs[v.r][v.cell]
 function reset(){controls.forEach((c,i)=>regs[-1-i]=c.initial)}
 reset()
 let size=0
 code.forEach(([op,args,plan],i)=>{
  const r=i+1,moving=args.some(v=>dynamic.has(v?.r))
  if(moving)dynamic.add(r)
  if(op==='column'){regs[r]=args;return}
  const inst={op,args,r,compute:plan&&prepare(plan)}
  all.push(inst)
  if(moving){
   clock.push(inst)
   size+=plan?plan.n*(plan.body.reduce((count,[,a])=>count+Math.max(1,a.length-1),0)+plan.output.length)
    :['sum','min','max'].includes(op)?args.length:1
  }
 })
 function arithmetic(op,a,get){
  switch(op){
   case '+':return get(a[0])+get(a[1])
   case '-':return get(a[0])-get(a[1])
   case '*':return get(a[0])*get(a[1])
   case '/':return get(a[0])/get(a[1])
   case 'index':{
    const j=get(a[0])
    if(!Number.isInteger(j)||j<0||j>=a[2])throw RangeError('Invalid item index')
    return get(a[1])
   }
   case 'polyline':{
    const [,x,y,n,reverse,move]=a,data=get(a[0]),coords=new Array(n*3)
    for(let i=0;i<n;i++){
     const j=reverse?n-1-i:i
     coords[3*i]=i===0&&move?'M':'L'
     coords[3*i+1]=data[x+j]
     coords[3*i+2]=data[y+j]
    }
    return coords.join(' ')
   }
   case 'rangeAt':
   case 'lookup':{
    const values=get(a[0]),table=op==='rangeAt'
    const start=table?a[1]:0,n=table?a[2]:values.length
    const x=Math.max(0,Math.min(n-1,get(a[table?3:1]))),i=Math.floor(x)
    const left=read(values[start+i])
    return x===i?left:left+(read(values[start+i+1])-left)*(x-i)
   }
   default:return ops(op,a.map(get))
  }
 }
 // Resolve scalar operands to dense slots once, outside the row loop. The
 // general evaluator handles column references, conditionals and aggregates.
 // No authored text becomes executable code, even in a standalone SVG.
 function prepare({n,initial,body,split,next,output}){
  const sine=ops.sin||(v=>ops('sin',[v])),cosine=ops.cos||(v=>ops('cos',[v]))
  const first=initial.length+1,base=first+body.length
  const constants=[],temp=[],mem=[]
  const index=v=>typeof v==='object'?v.r:base+constants.push(v)-1
  const tape=body.map(([op,a])=>{
   const kind=op==='^'&&a[1]===2?'square':op
   return {kind,x:index(a[0]),y:a.length>1?index(a[1]):0,a}
  })
  const fields=output.map(index),updates=next.map(index),start=initial.map(index)
  for(let i=0;i<base;i++)mem.push(0)
  for(const v of constants)mem.push(v)
  const get=v=>typeof v==='object'?mem[v.r]:v
  return function series(args){
   const data=new Float64Array(n*fields.length)
   for(let i=0;i<args.length;i++)mem[-1-i]=read(args[i])
   for(let i=0;i<start.length;i++)mem[i+1]=mem[start[i]]
   for(let i=0;i<n;i++){
    mem[0]=i
    const limit=i+1<n?tape.length:split
    for(let j=0;j<limit;j++){
     const {kind,x,y,a}=tape[j]
     let v
     switch(kind){
      case '+':v=mem[x]+mem[y];break
      case '-':v=mem[x]-mem[y];break
      case '*':v=mem[x]*mem[y];break
      case '/':v=mem[x]/mem[y];break
      case 'square':v=mem[x]*mem[x];break
      case 'sin':v=sine(mem[x]);break
      case 'cos':v=cosine(mem[x]);break
      default:v=arithmetic(kind,a,get)
     }
     if(!Number.isFinite(v))throw RangeError('Invalid '+body[j][0]+' in scan row '+i)
     mem[first+j]=v
    }
    for(let j=0;j<fields.length;j++)data[n*j+i]=mem[fields[j]]
    if(i+1===n)break
    for(let j=0;j<updates.length;j++)temp[j]=mem[updates[j]]
    for(let j=0;j<updates.length;j++)mem[j+1]=temp[j]
   }
   return data
  }
 }
 let previous
 function run(time){
  const full=!previous||controls.some((_,i)=>!Object.is(previous[i],regs[-1-i]))
  // A failed run must not leave a partially updated cache.
  if(full)previous=null
  regs[0]=time
  for(const {op,args,r,compute} of full?all:clock){
   if(compute){regs[r]=compute(args);continue}
   const value=arithmetic(op,args,read)
   if(typeof value==='string'?value.length>(op==='join'||op==='polyline'?32768:8192):!Number.isFinite(value))throw RangeError('Invalid scene result in '+op)
   regs[r]=value
  }
  if(full)previous=controls.map((_,i)=>regs[-1-i])
 }
 function snapshot(){
  const frame={0:regs[0]}
  for(const {r} of clock)frame[r]=regs[r]
  return frame
 }
 return {run,read,regs,reset,dynamic,size,snapshot}
}
