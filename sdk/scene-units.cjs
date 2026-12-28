'use strict'
// Erase dimensions at compile time. Values can be constants or register refs.
module.exports=function units(op,args,emit,type,check){
 const scalar=v=>type(v)==='number',unit=v=>type(v)==='quantity'
 const wrap=(value,d)=>({type:'quantity',value,d})
 if(op==='quantity'){
  check(args.length===5&&scalar(args[0])&&args.slice(1).every(Number.isSafeInteger),'Use quantity(value,mass,length,time,current) with constant integer powers')
  return wrap(args[0],args.slice(1))
 }
 check(args.every(v=>unit(v)||scalar(v)),'Use scalar physical quantities')
 const [a,b]=args.map(v=>unit(v)?v:wrap(v,[0,0,0,0]))
 const same=()=>check(a.d.every((x,i)=>x===b.d[i]),'Incompatible dimensions ['+a.d+'] and ['+b.d+']')
 if(op==='abs'&&args.length===1)return wrap(emit(op,[a.value]),a.d)
 if(op==='sqrt'&&args.length===1){
  check(a.d.every(x=>x%2===0),'Expected even powers for sqrt')
  return wrap(emit(op,[a.value]),a.d.map(x=>x/2))
 }
 check(args.length===2,'Use inUnit(value,unit) before '+op)
 if(op==='inUnit'){
  same()
  check(Number.isFinite(b.value)&&b.value>0,'Choose a positive constant reference unit')
  return emit('/',[a.value,b.value])
 }
 if(op==='^'){
  check(scalar(args[1])&&Number.isInteger(b.value)&&Math.abs(b.value)<=16,'Use a small integer unit exponent')
  const d=a.d.map(x=>x*b.value)
  check(d.every(Number.isSafeInteger),"Excessive unit powers")
  return wrap(emit(op,[a.value,b.value]),d)
 }
 if(op==='*'||op==='/'){
  const d=a.d.map((x,i)=>x+(op==='*'?1:-1)*b.d[i])
  check(d.every(Number.isSafeInteger),'Excessive unit powers')
  return wrap(emit(op,[a.value,b.value]),d)
 }
 if(op==='-'&&args[0]===0)return wrap(emit('-',[0,b.value]),b.d)
 same()
 if(['<','>','<=','>=','==','!='].includes(op))return emit(op,[a.value,b.value])
 check(['+','-','hypot','min','max'].includes(op),'Use inUnit(value,unit) before '+op)
 return wrap(emit(op,[a.value,b.value]),a.d)
}
