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
 if(op==='linearSystem'){
  count(4)
  const matrix=a.map(number),[x,y,u,v]=matrix
  return {...transfer([1],[x*v-y*u,-x-v,1]),matrix}
 }
 if(op==='stateFlow'){
  count(3)
  const {matrix}=get(a[0]),point=get(a[1]),duration=number(a[2])
  if(matrix?.length!==4||!get(a[0]).denominator||!point.dots||point.points.length!==1||point.points[0][2]!==0||!(duration>0))
   throw TypeError('Use stateFlow(linear system, planar point, positive time)')
  const [x,y,u,v]=matrix,[[p,q]]=point.points,m=(x+v)/2
  // exp(t A) = exp(t m) [c I + s (A - m I)] by Cayley-Hamilton.
  const k=((x-v)/2)**2+y*u,w=Math.sqrt(Math.abs(k))
  if((Math.abs(m)+w)*duration>100)throw RangeError('Shorten the time window')
  const steps=Math.max(128,Math.ceil(duration*w*16))
  const line=Array.from({length:steps+1},(_,i)=>{
   const t=duration*i/steps,h=w*t,r=Math.exp(m*t)
   // Split before scaling to retain the fast mode on its eigenvector.
   if(k>0&&h>.5){
    const high=Math.exp((m+w)*t),low=Math.exp((m-w)*t)
    const apply=(a,b)=>((a+b/w)*high+(a-b/w)*low)/2
    return [apply(p,(x-m)*p+y*q),apply(q,u*p+(v-m)*q),0]
   }
   const c=k<0?Math.cos(h):Math.cosh(h)
   const s=w===0?t:(k<0?Math.sin(h):Math.sinh(h))/w
   return [r*(c*p+s*((x-m)*p+y*q)),r*(c*q+s*(u*p+(v-m)*q)),0]
  })
  return {flat:true,lines:[line]}
 }
 if(op==='loopDiagram'||op==='poles'){
  count(1)
  const {diagram,poles}=require('./control-diagram.cjs')
  return (op==='poles'?poles:diagram)(get(a[0]))
 }
 if(op==='loopGain'){
  count(1)
  const {gain,forward}=get(a[0])
  if(!forward)throw TypeError('Expected feedback system')
  return {flat:true,lines:[],caption:{point:[3,-2,0],text:String(gain)}}
 }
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
  return {...transfer(n.slice(),d.map((c,i)=>c+(a[2]==='negative'?v:-v)*(n[i]||0))),sign:a[2],gain:v,forward:a[0]}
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
