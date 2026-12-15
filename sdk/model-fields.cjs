const {expr}=require('./lab-api.cjs')('light')
module.exports=function(op,a,{number,get,resolution,bounds}){
 const count=n=>{if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
 const finite=p=>{if(!p.every(Number.isFinite))throw RangeError('Undefined field or coordinate');return p}
 const compile=ss=>ss.map(s=>expr(s,['x','y','z']))
 if(op==='divergence'||op==='curl'){
  count(6);const fs=compile(a.slice(0,3)),p=finite(a.slice(3).map(number)),h=1e-5*Math.max(1,...p.map(Math.abs))
  const d=fs.map(f=>p.map((_,j)=>{const u=p.slice(),v=p.slice();u[j]+=h;v[j]-=h;return (f(...u)-f(...v))/(2*h)}))
  finite(d.flat());const value=op==='divergence'?d[0][0]+d[1][1]+d[2][2]:[d[2][1]-d[1][2],d[0][2]-d[2][0],d[1][0]-d[0][1]]
  const vector=Array.isArray(value)?value:[0,0,value]
  return {value,lines:[[p,finite(p.map((x,i)=>x+vector[i]))]],arrow:true}
 }
 if(op==='tensorEllipse'){
  count(3);const M=get(a[0])?.matrix,[x,y]=a.slice(1).map(number)
  if(!M||M.length!==2||M.some(r=>r.length!==2))throw TypeError('Expected a 2D matrix')
  const line=Array.from({length:65},(_,i)=>{const t=2*Math.PI*i/64;return finite([x+M[0][0]*Math.cos(t)+M[0][1]*Math.sin(t),y+M[1][0]*Math.cos(t)+M[1][1]*Math.sin(t),0])})
  return {lines:[line],flat:true}
 }
 if(op==='bloch'){
  count(2);const [theta,phi]=a.map(number),p=finite([Math.sin(theta)*Math.cos(phi),Math.sin(theta)*Math.sin(phi),Math.cos(theta)])
  return {lines:[[[0,0,0],p]],arrow:true,value:p}
 }
 if(op==='kepler'){
  count(2);const [axis,e]=a.map(number);if(!(axis>0&&e>=0&&e<1))throw RangeError('Expected positive axis and eccentricity in [0,1)')
  return {flat:true,lines:[Array.from({length:65},(_,i)=>{const t=2*Math.PI*i/64;return finite([axis*(Math.cos(t)-e),axis*Math.sqrt(1-e*e)*Math.sin(t),0])})]}
 }
 if(op==='streamline'){
  count(7);const G=get(a[0]);if(!G||!G.f)throw TypeError('Expected a graph')
  const fs=compile(a.slice(1,3)),[x,y,duration,steps]=a.slice(3).map(number)
  if(!Number.isInteger(steps)||steps<1||steps>2000)throw RangeError('Use 1 to 2000 steps')
  if(!(duration>0)||x<G.lo||x>G.hi||y<G.lo||y>G.hi)throw RangeError('Expected positive duration and seed inside graph')
  let p=[x,y];const line=[],h=duration/steps
  const v=q=>{const z=G.f(...q);return finite(fs.map(f=>f(...q,z)))}
  const plus=(q,k,t)=>q.map((u,i)=>u+k[i]*t)
  for(let i=0;i<=steps;i++){
   line.push(finite([...p,G.f(...p)]));if(i===steps)break
   const k1=v(p),k2=v(plus(p,k1,h/2)),k3=v(plus(p,k2,h/2)),k4=v(plus(p,k3,h))
   const q=finite(p.map((u,j)=>u+h*(k1[j]+2*k2[j]+2*k3[j]+k4[j])/6))
   if(q.some(u=>u<G.lo||u>G.hi))break;p=q
  }
  return {lines:[line],parent:a[0]}
 }
 if(op!=='fieldArrows')return undefined
 if(a.length!==3&&a.length!==4)throw TypeError('Use fieldArrows(graph,dx,dy[,size])')
 const size=a.length===4?number(a[3]):.35
 if(!(size>0&&size<=1))throw RangeError('Field arrow size must be in (0,1]')
 const G=get(a[0]);if(!G||!G.f)throw TypeError('Expected a graph')
 const fs=a.slice(1,3).map(s=>expr(s,['x','y','z'])),lines=[],n=Math.min(resolution,12),step=(G.hi-G.lo)/n
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  const x=G.lo+(i+.5)*step,y=G.lo+(j+.5)*step,z=G.f(x,y),v=fs.map(f=>f(x,y,z)),mag=Math.hypot(...v)
  if(![z,...v].every(Number.isFinite))throw RangeError('Undefined field')
  if(!mag)continue
  const X=x+v[0]/mag*step*size,Y=y+v[1]/mag*step*size,Z=G.f(X,Y)
  if(!Number.isFinite(Z))throw RangeError('Undefined surface')
  lines.push([[x,y,z],[X,Y,Z]])
 }
 return {lines,arrow:true,parent:a[0]}
}
