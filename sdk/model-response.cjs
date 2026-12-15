const {args}=require('./lab-api.cjs')()
function transfer(n,d){
 for(const p of [n,d]){
  if(p.some(v=>!Number.isFinite(v)))throw RangeError('Nonfinite transfer coefficient')
  while(p.length>1&&p.at(-1)===0)p.pop()
 }
 if(!d.some(Boolean))throw RangeError('Transfer denominator is singular')
 if(n.length>d.length)throw RangeError('Use a proper rational transfer function')
 const stable=d.length===1?true:d.length===2?d[0]*d[1]>0:d.length===3?d[0]*d[2]>0&&d[1]*d[2]>0:null
 return {numerator:n,denominator:d,stable,dc:d[0]?n[0]/d[0]:null}
}
function atFrequency(poly,w){
 let x=0,y=0
 for(let j=poly.length-1;j>=0;j--)[x,y]=[poly[j]-w*y,w*x]
 return [x,y]
}
module.exports=function response(op,a,{get,number}){
 const count=n=>{if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
 const marker=(x,y)=>({flat:true,reading:true,dots:true,points:[[x,y,0]]})
 if(op==='relaxation'){
  count(2)
  const [tau,gain]=a.map(number)
  if(tau<=0)throw RangeError('Use a positive time constant')
  return transfer([gain],[1,tau])
 }
 if(op==='transfer'){
  count(2)
  return transfer(...a.map(s=>{
   const m=/^coeff\((.+)\)$/.exec(s)
   if(!m)throw TypeError('Expected coeff(constant,linear,...)')
   const values=args(m[1]).map(number)
   if(values.length>9)throw RangeError('Use degree at most eight')
   return values
  }))
 }
 if(op==='bode'){
  count(2)
  const p=get(a[0])
  if(!p.omega||!['gain','phase'].includes(a[1]))throw TypeError('Use bode(phasor,gain|phase)')
  if(!p.magnitude)throw RangeError('Phase and decibel gain undefined at a zero')
  return marker(Math.log10(p.omega),a[1]==='phase'?p.phase:20*Math.log10(p.magnitude))
 }
 if(!['feedback','stepResponse','frequency'].includes(op))return
 count(op==='frequency'?2:3)
 const {numerator:n,denominator:d,dc}=get(a[0])
 if(!n||!d)throw TypeError('Expected a transfer function')
 const v=number(a[1])
 if(op==='feedback'){
  if(!['positive','negative'].includes(a[2]))throw TypeError('Specify positive or negative feedback')
  return transfer(n.slice(),d.map((c,i)=>c+(a[2]==='negative'?v:-v)*(n[i]||0)))
 }
 if(op==='stepResponse'){
  if(v<0||d.length!==2||n.length!==1||dc===null)throw RangeError('Use nonnegative time and a strictly proper first-order system with finite DC gain')
  const initial=number(a[2])
  return marker(v,initial+(initial-dc)*Math.expm1(-v*d[0]/d[1]))
 }
 if(!(v>0&&v<=1e12))throw RangeError('Use positive angular frequency up to 1e12')
 const [x,y]=atFrequency(n,v),[u,w]=atFrequency(d,v)
 const scale=Math.hypot(u,w)
 if(!scale||!Number.isFinite(scale))throw RangeError('Frequency at a pole or outside numeric range')
 const real=(x*(u/scale)+y*(w/scale))/scale,imaginary=(y*(u/scale)-x*(w/scale))/scale
 const magnitude=Math.hypot(real,imaginary)
 if(!Number.isFinite(magnitude))throw RangeError('Frequency response exceeds numeric range')
 return {flat:true,omega:v,real,imaginary,magnitude,phase:magnitude?180*Math.atan2(imaginary,real)/Math.PI:null,
  arrow:!!magnitude,lines:magnitude?[[[0,0,0],[real,imaginary,0]]]:[],points:[[real,imaginary,0]],dots:!magnitude}
}
