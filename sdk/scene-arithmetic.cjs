'use strict'
// Browser engines may return adjacent floating-point values for hypot and
// pow. Fix the operation order for the common cases so an offline revision
// can be verified by a different engine without relaxing byte equality.
module.exports=function arithmetic(base){
 // A decimal conversion per trig sample dominates long trajectories.
 // Preserve toFixed(12) at the rounding boundary and for signed zero.
 function trig(value){
  const n=Math.abs(value)*1e12,rounded=Math.round(n)
  if(rounded===0||Math.abs(n-rounded)===.5)return +value.toFixed(12)
  return (value<0?-rounded:rounded)/1e12
 }
 function operation(op,a){
  if(op==='sin')return trig(Math.sin(a[0]))
  if(op==='cos')return trig(Math.cos(a[0]))
  if(op==='hypot'){
   const scale=Math.max(Math.abs(a[0]),Math.abs(a[1]))
   if(!scale)return 0
   const x=a[0]/scale,y=a[1]/scale
   return scale*Math.sqrt(x*x+y*y)
  }
  if(op==='^'&&Number.isInteger(a[1])&&Math.abs(a[1])<=32){
   let value=1,factor=a[0],degree=Math.abs(a[1])
   if(a[1]<0&&Math.abs(factor)>1)factor=1/factor
   while(degree){
    if(degree&1)value*=factor
    degree>>=1
    if(degree)factor*=factor
   }
   return a[1]<0&&Math.abs(a[0])<=1?1/value:value
  }
  return base(op,a)
 }
 operation.sin=x=>trig(Math.sin(x))
 operation.cos=x=>trig(Math.cos(x))
 return operation
}
