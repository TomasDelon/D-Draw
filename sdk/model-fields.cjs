const {expr}=require('./lab-api.cjs')('light')
module.exports=function(op,a,{number,get,resolution,bounds}){
 const count=n=>{if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
 const finite=p=>{if(!p.every(Number.isFinite))throw RangeError('Undefined field or coordinate');return p}
 const compile=ss=>ss.map(s=>expr(s,['x','y','z']))
 if(op==='directions'){
  count(6)
  const [left,right,bottom,top,n]=a.slice(1).map(number)
  if(!(left<right&&bottom<top&&Number.isInteger(n)&&n>=2&&n<=32))throw RangeError('Use increasing bounds and 2 to 32 samples')
  const f=expr(a[0],['x','y']),lines=[]
  const dx=(right-left)/(n-1),dy=(top-bottom)/(n-1)
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const x=left+dx*i,y=bottom+dy*j,m=f(x,y)
   if(!Number.isFinite(m))continue
   const h=.29*Math.min(dx,dy)/Math.hypot(1,m)
   lines.push([finite([x-h,y-m*h,0]),finite([x+h,y+m*h,0])])
  }
  if(!lines.length)throw RangeError('No finite slopes')
  return {flat:true,lines,slope:a[0],window:[left,right,bottom,top]}
 }
 if(op==='solution'){
  count(3)
  const field=get(a[0]),seed=get(a[1])
  if(!field.window||!seed.flat||seed.points?.length!==1)throw TypeError('Use a direction field and a single planar seed')
  const [left,right,bottom,top]=field.window,[x,y]=seed.points[0]
  if(x<left||x>=right||y<bottom||y>top)throw RangeError('Choose a seed in the field before its right edge')
  const r=require('./ode.cjs').solve(['1',field.slope,'0'],[x,y,0],x,right,number(a[2]))
  if(r.diagnostic)throw RangeError('Integration stopped at step '+r.stepsCompleted)
  return {flat:true,lines:[r.points],maxError:r.maxError}
 }
 if(op==='lineIntegral'||op==='flux'){
  count(5)
  return integrate(compile(a.slice(1,4)),get(a[0]),op==='flux',number(a[4]))
 }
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

// Integrate along the same oriented edges or triangular facets that define
// the displayed geometry. Sample only a few of their directions for arrows.
function integrate(field,source,surface,orientation){
 if(Math.abs(orientation)!==1)throw RangeError('Choose orientation 1 or -1')
 const paths=surface?source.faces:source.lines
 if(!paths?.length)throw TypeError(surface?'Expected a surface mesh':'Expected an ordered path')
 const sub=(p,q)=>p.map((x,i)=>x-q[i])
 const contributions=[],samples=[]
 let span=0
 function add(p,v){
  const length=Math.hypot(...v)
  if(!length)return
  const value=orientation*v.reduce((s,x,i)=>s+x*field[i](...p),0)
  if(!Number.isFinite(value))throw RangeError('Undefined field at quadrature point')
  samples.push([p,v.map(x=>orientation*x/length)])
  contributions.push(value)
 }
 for(const path of paths){
  for(const p of path)span=Math.max(span,Math.hypot(...sub(p,path[0])))
  if(surface){
   for(let j=2;j<path.length;j++){
    const [a,b,c]=[path[0],path[j-1],path[j]]
    const [x,y,z]=sub(b,a),[u,v,w]=sub(c,a)
    add(a.map((t,i)=>(t+b[i]+c[i])/3),[(y*w-z*v)/2,(z*u-x*w)/2,(x*v-y*u)/2])
   }
  }else for(let j=1;j<path.length;j++){
   const a=path[j-1],b=path[j]
   add(a.map((x,i)=>(x+b[i])/2),sub(b,a))
  }
 }
 if(!samples.length)throw RangeError('Expected nondegenerate geometry')
 const lines=[],count=Math.min(samples.length,surface?16:8)
 for(let j=0;j<count;j++){
  const [p,d]=samples[Math.floor(j*samples.length/count)]
  lines.push([p,p.map((x,i)=>x+d[i]*span*(surface ? .85 : .1))])
 }
 const value=contributions.reduce((a,b)=>a+b,0)
 if(!Number.isFinite(value))throw RangeError('Rescale the field')
 return {flat:!!source.flat&&!surface,lines,arrow:true,value,orientation,contributions}
}
