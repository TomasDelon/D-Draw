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
  const inst={op,args,r,plan}
  all.push(inst)
  if(moving){
   clock.push(inst)
   size+=plan?plan.n*(plan.body.length+plan.output.length):1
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
 function series({n,initial,body,split,next,output},args){
  const mem=[],temp=[],data=new Float64Array(n*output.length)
  const get=v=>typeof v==='object'?mem[v.r]:v
  for(let i=0;i<args.length;i++)mem[-1-i]=read(args[i])
  for(let i=0;i<initial.length;i++)mem[i+1]=get(initial[i])
  for(let i=0;i<n;i++){
   mem[0]=i
   const limit=i+1<n?body.length:split
   for(let j=0;j<limit;j++){
    const [op,a]=body[j],v=arithmetic(op,a,get)
    if(!Number.isFinite(v))throw RangeError('Invalid '+op+' in scan row '+i)
    mem[initial.length+1+j]=v
   }
   for(let j=0;j<output.length;j++)data[n*j+i]=get(output[j])
   if(i+1===n)break
   for(let j=0;j<next.length;j++)temp[j]=get(next[j])
   for(let j=0;j<next.length;j++)mem[j+1]=temp[j]
  }
  return data
 }
 let previous
 function run(time){
  const full=!previous||controls.some((_,i)=>previous[i]!==regs[-1-i])
  // A failed run must not leave a partially updated cache.
  if(full)previous=null
  regs[0]=time
  for(const {op,args,r,plan} of full?all:clock){
   if(plan){regs[r]=series(plan,args);continue}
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
