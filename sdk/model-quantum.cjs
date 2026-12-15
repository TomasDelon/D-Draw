'use strict'
const {expr}=require('./lab-api.cjs')('light')
const pt=(x,y)=>[x,y,0]
const flat=(lines,extra)=>({flat:true,lines,...extra})
function spinor(a,b,c,d){
 const length=Math.hypot(a,b,c,d)
 if(!(length>0&&Number.isFinite(length)))throw RangeError('Choose a finite nonzero spinor')
 const amplitudes=[a,b,c,d].map(x=>x/length)
 const [u,v,w,z]=amplitudes
 const tip=[2*(u*w+v*z),2*(u*z-v*w),u*u+v*v-w*w-z*z]
 return {amplitudes,arrow:true,lines:[[[0,0,0],tip]]}
}
module.exports=function quantum(op,a,{get,number}){
 const count=n=>{if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
 if(op==='wavefunction'){
  count(4)
  const [re,im]=a.slice(0,2).map(s=>expr(s,['x'])),lo=number(a[2]),hi=number(a[3])
  if(!(hi>lo))throw RangeError('Choose an increasing interval')
  const h=(hi-lo)/256
  const samples=Array.from({length:257},(_,i)=>{
   const x=lo+i*h
   return [x,re(x),im(x)]
  })
  const norm=Math.sqrt(h*samples.reduce((s,[,u,v],i)=>s+(i===0||i===256?.5:1)*(u*u+v*v),0))
  if(!(norm>0&&Number.isFinite(norm)))throw RangeError('Choose a finite nonzero wavefunction norm')
  return {norm,lines:[samples.map(([x,u,v])=>[x,u/norm,v/norm])]}
 }
 if(op==='density'){
  count(1)
  const W=get(a[0])
  if(!W.norm)throw TypeError('Expected a wavefunction')
  return flat([W.lines[0].map(([x,u,v])=>pt(x,u*u+v*v))])
 }
 if(op==='spinor'){count(4);return spinor(...a.map(number))}
 if(op==='pauli'){
  count(2)
  const state=get(a[0]).amplitudes
  if(!state||!['x','y','z'].includes(a[1]))throw TypeError('Expected a spinor and x, y or z')
  const [u,v,w,z]=state
  if(a[1]==='x')return spinor(w,z,u,v)
  if(a[1]==='y')return spinor(z,-w,-v,u)
  return spinor(u,v,-w,-z)
 }
 if(op==='energyLevels'){
  const energies=a.map(number),span=energies.at(-1)-energies[0]
  if(a.length<2||a.length>32||!Number.isFinite(span)||energies.some((e,i)=>i&&e<=energies[i-1]))throw RangeError('Use 2 to 32 increasing energies')
  return flat(energies.map(e=>[pt(-.35*span,e),pt(.35*span,e)]),{energies})
 }
 if(op==='transition'){
  count(4)
  const E=get(a[0]).energies,[i,j,h]=a.slice(1).map(number)
  if(!E||i===j||![i,j].every(k=>Number.isInteger(k)&&k>=1&&k<=E.length)||h<=0)throw RangeError('Choose two different level indices and positive Planck constant')
  const delta=E[j-1]-E[i-1],frequency=Math.abs(delta)/h
  if(!Number.isFinite(frequency)||!frequency)throw RangeError('Frequency out of range')
  return flat([[pt(0,E[i-1]),pt(0,E[j-1])]],{arrow:true,delta,frequency,kind:delta>0?'absorption':'emission'})
 }
 if(op==='spectralLine'){
  if(!a.length||a.length>32)throw RangeError('Use 1 to 32 transitions')
  const frequencies=a.map(id=>get(id).frequency)
  if(!frequencies.every(f=>f>0))throw TypeError('Expected transitions')
  const span=Math.max(...frequencies)
  return flat([[pt(0,0),pt(span*1.1,0)],...frequencies.map(f=>[pt(f,0),pt(f,.45*span)])],{frequencies})
 }
 if(op==='isovalue'){
  count(2)
  const s=get(a[0]),level=number(a[1])
  if(!s.field||s.level!==undefined)throw TypeError('Use a scalar solid field')
  return {field:(x,y,z)=>s.field(x,y,z)-level,level,cost:s.cost}
 }
}
