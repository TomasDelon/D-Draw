const {expr}=require('./lab-api.cjs')('light')
const pt=(x,y)=>[x,y,0]
const samples=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
module.exports=function physical(op,a,{number,get}){
 const count=n=>{if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
 if(op==='boost'){
  count(2)
  const o=get(a[0]),b=number(a[1]),g=1/Math.sqrt(1-b*b)
  if(!(Math.abs(b)<1))throw RangeError('Relative speed must have magnitude below one')
  if(!o.flat||!(o.lines||o.dots||o.faces))throw TypeError('Use planar x,ct geometry')
  const map=([x,t])=>pt(g*(x-b*t),g*(t-b*x))
  return {flat:true,lines:o.lines?.map(l=>l.map(map)),faces:o.faces?.map(l=>l.map(map)),points:o.points?.map(map),dots:o.dots,arrow:o.arrow}
 }
 if(op==='polarization'){
  count(3)
  const [x,y,phase]=a.map(number)
  return {flat:true,lines:[samples(192,u=>pt(x*Math.cos(2*Math.PI*u),y*Math.cos(2*Math.PI*u+phase)))]}
 }
 if(op==='pvCycle'){
  if(a.length<6||a.length%2||a.length>128)throw TypeError('Supply 3 to 64 volume,pressure pairs')
  const points=[]
  for(let i=0;i<a.length;i+=2){
   const v=number(a[i]),p=number(a[i+1])
   if(v<=0||p<0)throw RangeError('Use positive volume and nonnegative absolute pressure')
   points.push(pt(v,p))
  }
  let work=0
  const lines=points.map(([v,p],i)=>{
   const next=points[(i+1)%points.length]
   work+=(next[0]-v)*(p+next[1])/2
   const middle=pt((v+next[0])/2,(p+next[1])/2)
   return [[points[i],middle],[middle,next]]
  })
  return {flat:true,lines:lines.flat(),arrow:true,work}
 }
 if(op==='boltzmann'){
  if(a.length<3||a.length>65)throw RangeError('Supply thermal energy and 2 to 64 energies')
  const [kT,...E]=a.map(number),low=Math.min(...E)
  if(kT<0)throw RangeError('Use nonnegative thermal energy')
  const weights=E.map(e=>kT===0?Number(e===low):Math.exp((low-e)/kT))
  const sum=weights.reduce((x,y)=>x+y)
  const probabilities=weights.map(w=>w/sum)
  const points=probabilities.map((p,i)=>pt(i/E.length,p))
  return {flat:true,points,dots:true,probabilities,lines:points.map(p=>[pt(p[0],0),p])}
 }
 if(op==='slab'){
  if(a.length<5||a.length%2!==1||a.length>67)throw RangeError('Supply area, boundary temperatures and 1 to 32 thickness,conductivity pairs')
  const [area,left,right,...layers]=a.map(number)
  if(area<=0||layers.some(v=>v<=0))throw RangeError('Use positive area, thickness and conductivity')
  let resistance=0,x=0
  const profile=[pt(0,0)]
  for(let i=0;i<layers.length;i+=2){
   x+=layers[i]
   resistance+=layers[i]/layers[i+1]
   profile.push(pt(x,resistance))
  }
  const flux=(left-right)/resistance
  return {flat:true,flux,power:flux*area,lines:[profile.map(([x,r])=>pt(x,left-r*flux))]}
 }
 if(op==='wireField'){
  count(2)
  const [I,r]=a.map(number)
  if(r<=0)throw RangeError('Choose a positive radius')
  const lines=[]
  for(let j=1;j<=3;j++)for(let i=0;i<4*j+2;i++){
   const angle=2*Math.PI*i/(4*j+2),x=j*r*Math.cos(angle),y=j*r*Math.sin(angle)
   const scale=.85*Math.sign(I)/(j*j)
   lines.push([pt(x,y),pt(x-scale*y,y+scale*x)])
  }
  return {flat:true,lines,arrow:true,relativeField:[1,2,3].map(j=>I/(r*j))}
 }
 if(op==='induction'){
  count(5)
  const f=expr(a[0],['t']),[lo,hi,t,n]=a.slice(1).map(number)
  if(!(lo<hi&&t>=lo&&t<=hi&&Number.isSafeInteger(n)&&n>0))throw RangeError('Check time interval and positive integer turns')
  const h=(hi-lo)*1e-5
  const emf=u=>-n*(u-h<lo?(-3*f(u)+4*f(u+h)-f(u+2*h)):u+h>hi?(3*f(u)-4*f(u-h)+f(u-2*h)):f(u+h)-f(u-h))/(2*h)
  const curve=samples(192,s=>{const u=lo+(hi-lo)*s;return pt(u,emf(u))})
  if(curve.some(p=>!Number.isFinite(p[1])))throw RangeError('Supply smooth finite flux')
  return {flat:true,emf:emf(t),points:[pt(t,emf(t))],dots:true,lines:[curve]}
 }
}
