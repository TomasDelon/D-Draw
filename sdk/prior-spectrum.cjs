// Preserve old .dd sources and exact revision geometry. New studies use model primitives.
module.exports=function priorSpectrum(op,a,{get,number},pt,flat){
 if(op==='energyLevels'){
  const energies=a.map(number),span=energies.at(-1)-energies[0]
  if(a.length<2||a.length>32||!Number.isFinite(span)||energies.some((e,i)=>i&&e<=energies[i-1]))throw RangeError('Use 2 to 32 increasing energies')
  return flat(energies.map(e=>[pt(-.35*span,e),pt(.35*span,e)]),{energies})
 }
 if(op==='transition'){
  if(a.length!==4)throw TypeError('transition expects 4 arguments')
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
}
