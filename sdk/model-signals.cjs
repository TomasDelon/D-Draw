'use strict'
const {expr}=require('./lab-api.cjs')('light')
module.exports=function signals(op,a,{number}) {
 const count=n=>{if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
 const val=s=>{const x=number(s);if(!Number.isFinite(x))throw RangeError('Expected finite number');return x}
 const integer=(s,min,max)=>{const x=val(s);if(!Number.isInteger(x)||x<min||x>max)throw RangeError('Expected integer from '+min+' to '+max);return x}
 const interval=(l,h)=>{l=val(l);h=val(h);if(!(h>l))throw RangeError('Expected increasing interval');return [l,h]}
 if(op==='contour'){
  if(a.length!==6)count(5)
  const orientation=a.length===6?val(a[5]):1
  if(Math.abs(orientation)!==1)throw RangeError('Use orientation 1 or -1')
  const complex=require('./complex-grid.cjs'),tree=complex.parse(a[0]),cx=val(a[1]),cy=val(a[2]),radius=val(a[3]),n=integer(a[4],4,4096)
  if(!(radius>0&&radius<=1e6))throw RangeError('Expected positive radius at most 1000000')
  const dt=orientation*2*Math.PI/n,line=[[0,0,0]];let real=0,imag=0,previous=null
  function sample(t){const c=Math.cos(t),s=Math.sin(t),cuts=[],value=complex.evaluate(tree,[cx+radius*c,cy+radius*s],cuts);if(!value.every(Number.isFinite)||Math.hypot(...value)>1e12)throw RangeError('Non-finite or unbounded contour sample');if(previous&&cuts.some((p,i)=>!previous[i]||!p.every(Number.isFinite)||Math.abs(Math.atan2(p[1],p[0])-Math.atan2(previous[i][1],previous[i][0]))>Math.PI))throw RangeError('Contour crosses a branch cut');previous=cuts;return value}
  sample(0)
  for(let i=0;i<n;i++){const t=(i+.5)*dt,[u,v]=sample(t),dx=-radius*Math.sin(t)*dt,dy=radius*Math.cos(t)*dt;real+=u*dx-v*dy;imag+=u*dy+v*dx;if(!Number.isFinite(real)||!Number.isFinite(imag))throw RangeError('Non-finite contour integral');line.push([real,imag,0]);sample((i+1)*dt)}
  return {flat:true,lines:[line],estimate:[real,imag],residue:[imag/(orientation*2*Math.PI),-real/(orientation*2*Math.PI)]}
 }
 if(op==='haar'){
  const n=a.length;if(n<1||n>1024||(n&(n-1)))throw RangeError('Haar needs a power of two coefficients, at most 1024')
  const coeff=a.map(val);let values=[coeff[0]]
  for(let width=1;width<n;width*=2){const next=[];for(let i=0;i<width;i++)next.push(values[i]+coeff[width+i],values[i]-coeff[width+i]);values=next}
  const line=[];for(let i=0;i<n;i++)line.push([i/n,values[i],0],[(i+1)/n,values[i],0]);return {flat:true,lines:[line]}
 }
 if(op==='convolution'){
  count(8);const f=expr(a[0],['x']),g=expr(a[1],['x']),[lo,hi]=interval(a[2],a[3]),[start,end]=interval(a[4],a[5]),samples=integer(a[6],1,512),steps=integer(a[7],1,2048)
  if((samples+1)*(steps+1)>500000)throw RangeError('Sampling budget exceeded')
  const h=(hi-lo)/steps,line=[]
  for(let i=0;i<=samples;i++){const x=start+(end-start)*i/samples;let sum=0;for(let j=0;j<=steps;j++){const t=lo+j*h,v=f(t)*g(x-t);if(!Number.isFinite(v))throw RangeError('Non-finite convolution sample');sum+=(j===0||j===steps?.5:1)*v}const y=sum*h;if(!Number.isFinite(y))throw RangeError('Non-finite convolution result');line.push([x,y,0])}
  return {flat:true,lines:[line]}
 }
}
