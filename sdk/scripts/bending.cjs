'use strict'
// Offline inverse map for a distant observer. Radius and impact parameter
// are in Schwarzschild radii. Integrate u=1/r, u''=1.5u²-u from infinity.
// On the first excursion u increases with initial slope at fixed azimuth.
// Rays past their first escape or horizon bracket the two sides of the root.
function shoot(slope,angle,n){
 let u=0,v=slope
 const h=angle/n,f=x=>1.5*x*x-x
 for(let i=0;i<n;i++){
  const a=f(u),b=f(u+h*v/2),c=f(u+h*v/2+h*h*a/4),d=f(u+h*v+h*h*b/2)
  u+=h*v+h*h*(a+b+c)/6
  v+=h*(a+2*b+2*c+d)/6
  if(u>=1)return 1
  if(u<0)return 0
 }
 return u
}
function inverse(r,angle){
 if(!angle)return 0
 let lo=0,hi=Math.max(1,2/(r*angle))
 for(let i=0;i<34;i++){
  const mid=(lo+hi)/2
  if(shoot(mid,angle,Math.ceil(angle*48))<1/r)lo=mid
  else hi=mid
 }
 return 2/(lo+hi)
}
function generate(){
 const lines=['// Numerical Schwarzschild null rays. Regenerate with node sdk/scripts/bending.cjs.']
 const names=[]
 for(let i=0;i<=24;i++){
  const row=Array.from({length:169},(_,j)=>+inverse(3+i/2,j*Math.PI/56).toFixed(6))
  names.push('rayRow'+i)
  lines.push('rayRow'+i+'=list('+row.join(',')+')')
 }
 lines.push('rayTable=concat('+names.join(',')+')',
 'raySample(row,phi)=at(rayTable,169*row+min(168,max(0,phi*56/pi)))',
 'rayBlend(z,phi)=mix(raySample(floor(z),phi),raySample(min(24,floor(z)+1),phi),z-floor(z))',
 'impact(radius,phi)=rayBlend(min(24,max(0,2*(radius-3))),phi)')
 return lines.join('\n')+'\n'
}
if(require.main===module)require('fs').writeFileSync(__dirname+'/../examples/assets/bending.dd',generate())
module.exports={generate,shoot,inverse}
