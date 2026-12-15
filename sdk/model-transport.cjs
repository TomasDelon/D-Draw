const {expr}=require('./lab-api.cjs')('light')
module.exports=function(op,a,{number,resolution,bounds,get}){
 const count=n=>{if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
 const finite=p=>{if(!p.every(Number.isFinite))throw RangeError('Expected finite geometry');return p}
 const mesh=f=>{
  const n=Math.min(64,resolution),[x0,x1,y0,y1]=bounds
  if(!Number.isInteger(n)||n<1||![x0,x1,y0,y1].every(Number.isFinite)||!(x1>x0&&y1>y0))throw RangeError('Expected valid mesh bounds and resolution')
  const rows=Array.from({length:n+1},(_,i)=>Array.from({length:n+1},(_,j)=>{const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*j/n;return finite([x,y,f(x,y)])}))
  const faces=[];for(let i=0;i<n;i++)for(let j=0;j<n;j++)faces.push([rows[i][j],rows[i+1][j],rows[i+1][j+1],rows[i][j+1]])
  return {faces}
 }
 if(op==='probabilityDensity'){
  count(2);const re=expr(a[0],['x','y']),im=expr(a[1],['x','y'])
  return mesh((x,y)=>{const u=re(x,y),v=im(x,y);return u*u+v*v})
 }
 if(op==='electrostatic'){
  const soft=number(a[0]),values=[]
  if(!(soft>0))throw RangeError('Expected positive softening')
  for(let i=1;i<a.length;){
   const q=number(a[i++])
   if(/^[A-Z]\w*$/.test(a[i])){
    const site=get(a[i++])
    if(site.points?.length!==1)throw TypeError('Expected a named single point for each charge')
    values.push(q,...site.points[0])
   }else{
    if(i+3>a.length)throw TypeError('Supply charge and a point or three coordinates')
    values.push(q,number(a[i]),number(a[i+1]),number(a[i+2]))
    i+=3
   }
  }
  if(!values.length||values.length>64)throw TypeError('Expected 1 to 16 charges')
  finite([soft,...values])
  const geometry=mesh((x,y)=>{
   let v=0
   for(let i=0;i<values.length;i+=4)v+=values[i]/Math.hypot(x-values[i+1],y-values[i+2],values[i+3],soft)
   return v
  })
  return {...geometry,softening:soft,charges:values}
 }
 if(op==='electric'){
  count(2)
  const {charges,softening}=get(a[0]),n=number(a[1])
  if(!charges||!Number.isInteger(n)||n<2||n>32)throw TypeError('Use electric(potential,2..32)')
  const [x0,x1,y0,y1]=bounds,dx=(x1-x0)/(n-1),dy=(y1-y0)/(n-1)
  const samples=[],lines=[]
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){
   const x=x0+i*dx,y=y0+j*dy
   let potential=0,X=0,Y=0
   for(let k=0;k<charges.length;k+=4){
    const u=x-charges[k+1],v=y-charges[k+2],r=Math.hypot(u,v,charges[k+3],softening)
    const w=charges[k]/r
    potential+=w
    X+=w*u/(r*r);Y+=w*v/(r*r)
   }
   samples.push([finite([x,y,potential]),finite([X,Y])])
   const length=Math.hypot(X,Y)
   if(!length)continue
   const h=.32*Math.min(dx,dy)/length
   lines.push([finite([x-h*X,y-h*Y,0]),finite([x+h*X,y+h*Y,0])])
  }
  return {flat:true,lines,arrow:true,samples}
 }
 if(op==='discCollision'){
  count(13);const v=a.map(number);finite(v)
  const [x1,y1,vx1,vy1,m1,r1,x2,y2,vx2,vy2,m2,r2,time]=v
  if(!(m1>0&&m2>0&&r1>0&&r2>0&&time>=0))throw RangeError('Expected positive masses and radii and nonnegative time')
  const p=[[x1,y1],[x2,y2]],vel=[[vx1,vy1],[vx2,vy2]],d=[x2-x1,y2-y1],dv=[vx2-vx1,vy2-vy1],radius=r1+r2,dist=Math.hypot(...d)
  if(dist<radius-1e-10*Math.max(1,radius))throw RangeError('Discs initially overlap')
  const aa=dv[0]**2+dv[1]**2,bb=2*(d[0]*dv[0]+d[1]*dv[1]),cc=Math.max(0,dist**2-radius**2),disc=bb*bb-4*aa*cc
  let hit=null
  if(aa>0&&bb<0&&disc>=0){const t=2*cc/(-bb+Math.sqrt(disc));if(t<=time)hit=t}
  const at=t=>p.map((q,i)=>q.map((x,j)=>x+vel[i][j]*t))
  let centers
  if(hit!==null){
   const contact=at(hit),n=contact[1].map((x,j)=>(x-contact[0][j])/radius),speed=dv[0]*n[0]+dv[1]*n[1],impulse=-2*speed/(1/m1+1/m2)
   vel[0]=vel[0].map((x,j)=>x-impulse*n[j]/m1);vel[1]=vel[1].map((x,j)=>x+impulse*n[j]/m2)
   centers=contact.map((q,i)=>q.map((x,j)=>x+vel[i][j]*(time-hit)))
  }else centers=at(time)
  finite([...centers.flat(),...vel.flat()])
  const circle=(c,r)=>Array.from({length:65},(_,i)=>finite([c[0]+r*Math.cos(2*Math.PI*i/64),c[1]+r*Math.sin(2*Math.PI*i/64),0]))
  const lines=[circle(p[0],r1),circle(p[1],r2),circle(centers[0],r1),circle(centers[1],r2)]
  return {flat:true,lines,points:[...p,...centers].map(q=>[...q,0]),dots:true,centers,velocities:vel,collisionTime:hit}
 }
 if(op==='sphereTransport'){
  count(8)
  const theta=expr(a[0],['t']),phi=expr(a[1],['t']),[start,end,...rest]=a.slice(2).map(number),v=rest.slice(0,3),steps=rest[3]
  if(!(end>start)||!Number.isInteger(steps)||steps<1||steps>2048)throw RangeError('Expected increasing interval and 1 to 2048 steps')
  const point=t=>{const th=theta(t),ph=phi(t);return finite([Math.sin(th)*Math.cos(ph),Math.sin(th)*Math.sin(ph),Math.cos(th)])}
  let p=point(start),w=finite(v),length=Math.hypot(...w)
  if(!length||Math.abs(p.reduce((s,x,i)=>s+x*w[i],0))>1e-8*length)throw RangeError('Expected a nonzero tangent vector')
  const curve=[p],tips=[finite(p.map((x,i)=>x+w[i]))]
  for(let i=1;i<=steps;i++){
   const q=point(start+(end-start)*i/steps),cross=[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]],s=Math.hypot(...cross),c=p.reduce((sum,x,j)=>sum+x*q[j],0)
   if(s<1e-12&&c<0)throw RangeError('Antipodal samples require more steps')
   if(s>1e-12){const k=cross.map(x=>x/s),dot=k.reduce((sum,x,j)=>sum+x*w[j],0),kw=[k[1]*w[2]-k[2]*w[1],k[2]*w[0]-k[0]*w[2],k[0]*w[1]-k[1]*w[0]];w=finite(w.map((x,j)=>x*c+kw[j]*s+k[j]*dot*(1-c)))}
   p=q;curve.push(p);tips.push(finite(p.map((x,j)=>x+w[j])))
  }
  return {lines:[curve,tips,[p,tips.at(-1)]]}
 }
}
