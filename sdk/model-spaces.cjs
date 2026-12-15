module.exports=function(op,a,{number,get,resolution,bounds}){
 const count=n=>{if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
 const n=()=>a.map(number)
 if(op==='hyperbolicArc'){
  count(4);const [x,y,u,v]=n()
  if(Math.hypot(x,y)>=1||Math.hypot(u,v)>=1)throw RangeError('Endpoints must lie inside the unit disk')
  const det=x*v-y*u,points=[]
  if(Math.abs(det)<1e-12){for(let i=0;i<=resolution*6;i++){const t=i/(resolution*6);points.push([x+(u-x)*t,y+(v-y)*t,0])}}
  else{
   const b=(1+x*x+y*y)/2,c=(1+u*u+v*v)/2,cx=(b*v-y*c)/det,cy=(x*c-b*u)/det,r=Math.hypot(cx-x,cy-y)
   let start=Math.atan2(y-cy,x-cx),delta=Math.atan2(v-cy,u-cx)-start
   delta=((delta+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI
   for(let i=0;i<=resolution*6;i++){const t=start+delta*i/(resolution*6);points.push([cx+r*Math.cos(t),cy+r*Math.sin(t),0])}
   points[0]=[x,y,0];points[points.length-1]=[u,v,0]
  }
  return {flat:true,lines:[points],points}
 }
 if(op==='lattice'||op==='reciprocal'){
  count(op==='lattice'?5:1)
  let [x,y,u,v,k]=op==='lattice'?n():[]
  if(op==='reciprocal'){
   const L=get(a[0])
   if(!L.basis||!L.extent)throw TypeError('Expected a planar lattice')
   const [[a1,a2],[b1,b2]]=L.basis,f=2*Math.PI/(a1*b2-a2*b1)
   x=f*b2;y=-f*b1;u=-f*a2;v=f*a1;k=L.extent
  }
  if(!Number.isInteger(k)||k<1||k>32||Math.abs(x*v-y*u)<1e-12)throw RangeError('Use independent lattice vectors and extent 1–32')
  const p=(i,j)=>[i*x+j*u,i*y+j*v,0],lines=[]
  for(let i=-k;i<=k;i++)lines.push([p(i,-k),p(i,k)],[p(-k,i),p(k,i)])
  return {flat:true,lines,basis:[[x,y],[u,v]],extent:k,reciprocal:op==='reciprocal'}
 }
 if(op==='band'){
  count(4)
  const G=get(a[0]),[index,hopping,center]=a.slice(1).map(number)
  if(!G.reciprocal||![1,2].includes(index))throw TypeError('Use band(reciprocal lattice,1 or 2,hopping,center)')
  const length=Math.hypot(...G.basis[index-1])
  const curve=Array.from({length:257},(_,i)=>{
   const u=(i-128)/256
   return [length*u,center-2*hopping*Math.cos(2*Math.PI*u),0]
  })
  return {flat:true,lines:[curve]}
 }
 if(op==='torusKnot'){
  count(4);const [p,q,R,r]=n()
  if(!Number.isInteger(p)||!Number.isInteger(q)||!p||!q||Math.abs(p)>32||Math.abs(q)>32||!(R>r&&r>0))throw RangeError('Use nonzero integer windings up to 32 and major radius > minor radius > 0')
  const steps=Math.min(4096,Math.max(48,resolution*6*Math.max(Math.abs(p),Math.abs(q)))),points=[]
  for(let i=0;i<=steps;i++){const t=2*Math.PI*i/steps;points.push([(R+r*Math.cos(q*t))*Math.cos(p*t),(R+r*Math.cos(q*t))*Math.sin(p*t),r*Math.sin(q*t)])}
  points[steps]=points[0].slice()
  return {points,lines:[points]}
 }
 if(op==='stereographic'){
  count(1);const o=get(a[0]);if(!o.lines)throw TypeError('Expected path geometry on the unit sphere')
  const lines=o.lines.map(line=>line.map(([x,y,z])=>{
   if(Math.abs(Math.hypot(x,y,z)-1)>1e-6||1-z<1e-8)throw RangeError('Expected unit-sphere points away from the north pole')
   const p=[x/(1-z),y/(1-z),0];if(!p.every(Number.isFinite))throw RangeError('Projection is unbounded');return p
  }))
  return {flat:true,lines}
 }
 if(op==='orbit'){
  count(3);const A=get(a[0]).matrix,o=get(a[1]),k=number(a[2])
  if(!A||![2,3].includes(A.length)||A.some(row=>row.length!==A.length||!row.every(Number.isFinite))||!o.lines||o.frames||o.graph||o.anchor||A.length===2&&!o.flat)throw TypeError('Expected a compatible matrix and path geometry')
  if(!Number.isInteger(k)||k<1||k>64||o.lines.reduce((s,l)=>s+l.length,0)*k>50000)throw RangeError('Orbit exceeds its size limit')
  let current=o.lines.map(line=>line.map(p=>p.slice())),lines=[]
  for(let i=0;i<k;i++){
   lines.push(...current)
   current=current.map(line=>line.map(p=>{const q=A.map(row=>row.reduce((sum,v,j)=>sum+v*p[j],0));if(!q.every(Number.isFinite)||q.some(x=>Math.abs(x)>1e12))throw RangeError('Orbit diverges');if(q.length===2)q.push(0);return q}))
  }
  return {flat:A.length===2,lines}
 }
 if(op==='modularPath'){
  count(2);const [p,q]=n()
  if(!Number.isInteger(p)||!Number.isInteger(q)||q<1||q>1000||Math.abs(p)>1000)throw RangeError('Use integer numerator and positive denominator up to 1000')
  // Euclidean algorithm convergents, drawn as upper-half-plane Farey arcs.
  let x=p,y=q,terms=[]
  while(y){const a=Math.floor(x/y);terms.push(a);[x,y]=[y,x-a*y]}
  let h0=0,h1=1,k0=1,k1=0,values=[]
  for(const a of terms){const h=a*h1+h0,k=a*k1+k0;values.push(h/k);[h0,h1,k0,k1]=[h1,h,k1,k]}
  const lines=[]
  for(let i=1;i<values.length;i++){
   const l=values[i-1],r=values[i],center=(l+r)/2,rad=Math.abs(r-l)/2,line=[]
   for(let j=0;j<=resolution*3;j++){const t=Math.PI*j/(resolution*3);line.push([center+(l-center)*Math.cos(t),rad*Math.sin(t),0])}
   lines.push(line)
  }
  return {flat:true,lines}
 }

}
