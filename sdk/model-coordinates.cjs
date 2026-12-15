const dot=(p,q)=>p.reduce((s,x,i)=>s+x*q[i],0)
function section4(normal,offset){
 const norm=Math.hypot(...normal)
 if(!(norm>0&&Number.isFinite(norm)))throw RangeError('Expected a nonzero finite 4D normal')
 const n=normal.map(v=>v/norm),d=offset/norm
 // A Householder reflection places the section normal on the last axis.
 const h=n.slice()
 h[3]+=h[3]>=0?1:-1
 const project=p=>p.slice(0,3).map((x,i)=>x-2*dot(p,h)/dot(h,h)*h[i])
 const vertices4=[]
 function add(p){
  if(!vertices4.some(q=>p.every((x,j)=>Math.abs(x-q[j])<1e-10)))vertices4.push(p)
 }
 for(let mask=0;mask<16;mask++){
  const p=n.map((_,j)=>mask&(1<<j)?1:-1)
  const dist=dot(p,n)-d
  if(Math.abs(dist)<1e-12)add(p)
  for(let j=0;j<4;j++)if(p[j]===-1&&n[j]){
   const t=-dist/n[j]
   if(t>0&&t<2){
    const q=p.slice();q[j]+=t;add(q)
   }
  }
 }
 const points=vertices4.map(project),edges=[]
 // Adjacent vertices share enough independent active cube constraints to
 // leave a one-dimensional face after intersecting the section plane.
 vertices4.forEach((p,i)=>vertices4.slice(0,i).forEach((q,j)=>{
  const free=n.filter((_,k)=>!(Math.abs(Math.abs(p[k])-1)<1e-10&&Math.abs(q[k]-p[k])<1e-10))
  if(free.length-Number(free.some(x=>Math.abs(x)>1e-12))===1)edges.push([j,i])
 }))
 return {vertices4,edges,points,dots:true,flat:false,lines:edges.map(([i,j])=>[points[i],points[j]])}
}
module.exports=function coordinates(op,a,{get,number,resolution}){
 const count=n=>{if(a.length!==n)throw TypeError(op+' expects '+n+' arguments')}
 function point(id){
  const ps=get(id).points
  if(ps?.length!==1||ps[0][2]!==0)throw TypeError('Expected one planar point '+id)
  return ps[0]
 }
 const mark=(x,y)=>({flat:true,points:[[x,y,0]],dots:true})
 if(op==='section4'){count(5);return section4(a.slice(0,4).map(number),number(a[4]))}
 if(op==='polarPoint'){
  count(3)
  const [x,y]=point(a[0]),r=number(a[1]),angle=number(a[2])
  return mark(x+r*Math.cos(angle),y+r*Math.sin(angle))
 }
 if(op==='ordinate'){
  if(a.length===2)return {...mark(number(a[1]),point(a[0])[1]),reading:true}
  if(a.length!==3&&a.length!==4)throw TypeError('Use ordinate(point,input,axis[,decimals])')
  const p=get(a[0]),index=['x','y','z'].indexOf(a[2])
  if(p.points?.length!==1||index<0)throw TypeError('Choose a single point and coordinate x, y or z')
  const value=p.points[0][index],result={flat:true,dots:true,reading:true,points:[[number(a[1]),value,0]]}
  if(a.length===4){
   const digits=number(a[3])
   if(!Number.isInteger(digits)||digits<0||digits>6)throw RangeError('Choose 0 to 6 decimals')
   result.caption={text:value.toFixed(digits)}
  }
  return result
 }
 if(op==='projective'){count(3);return projective(get(a[0]).matrix,get(a[1]),number(a[2]))}
 if(op==='invert'){
  count(3)
  const source=get(a[0]),[x,y]=point(a[1]),radius=number(a[2])
  if(radius<=0)throw RangeError('Use a positive inversion radius')
  const circle=source.flat&&source.type==='circle'
  const [X,Y]=circle?source.center:point(a[0])
  const dx=X-x,dy=Y-y,r=circle?source.radius:0,d=Math.hypot(dx,dy)
  const k=radius**2/((d-r)*(d+r))
  if(!circle)return d?mark(x+k*dx,y+k*dy):{type:'excluded',flat:true,lines:[],excluded:[x,y,0]}
  if(Math.abs(d-r)<=32*Number.EPSILON*Math.max(d,r)){
   const h=radius**2/(2*d),u=dx/d,v=dy/d
   const at=t=>[x+h*u-t*v,y+h*v+t*u,0]
   return {type:'line',excluded:[x,y,0],flat:true,lines:[[at(-2*radius),at(2*radius)]]}
  }
  const solids=require('./model-solids.cjs')
  return {...solids.section({center:[x+k*dx,y+k*dy,0],radius:Math.abs(k*r)},solids.plane([0,0,1,0]).plane,resolution),flat:true}
 }
 if(op!=='conic')return
 count(5)
 const [x,y]=point(a[0]),[X,Y]=point(a[1]),[U,V]=point(a[2])
 const e=number(a[3]),extent=number(a[4]),length=Math.hypot(U-X,V-Y)
 if(!(e>0&&extent>0&&length>0))throw RangeError('Use distinct directrix points, positive eccentricity and extent')
 let nx=(V-Y)/length,ny=(X-U)/length
 const d=(X-x)*nx+(Y-y)*ny
 if(!d)throw RangeError('Focus lies on the directrix')
 nx*=Math.sign(d);ny*=Math.sign(d)
 const lines=[]
 for(const sign of e>1?[1,-1]:[1]){
  const lower=Math.abs(d)/extent-sign/e
  if(lower>1)continue
  const stop=Math.acos(Math.max(-1,lower))
  lines.push(Array.from({length:385},(_,i)=>{
   const a=stop*(i/192-1),c=Math.cos(a),s=Math.sin(a)
   const r=Math.abs(d)/(c+sign/e)
   return [x+r*(nx*c-ny*s),y+r*(ny*c+nx*s),0]
  }))
 }
 return {flat:true,lines,eccentricity:e,focus:[x,y,0]}
}

// Clip each homogeneous segment against the two cones above and below W=0.
// Dividing first would connect rays on opposite sides of the horizon.
function projective(matrix,source,limit){
 if(matrix?.length!==3||!source.flat||source.faces?.length||!(limit>0))throw TypeError('Use a 3×3 matrix, planar strokes or dots and a positive clip radius')
 const norm=Math.max(...matrix.flat().map(Math.abs))
 if(!norm)throw RangeError('Singular projective matrix')
 const M=matrix.map(row=>row.map(x=>x/norm))
 if(Math.abs(require('./matrix.cjs').determinant(M))<1e-13)throw RangeError('Singular or poorly conditioned projective matrix')
 const lift=([x,y])=>M.map(([a,b,c])=>a*x+b*y+c)
 const plane=([x,y,w])=>[x/w,y/w,0]
 const mix=(p,q,t)=>p.map((x,i)=>x+(q[i]-x)*t)
 const lines=[],points=[],excluded=[]
 for(const p of source.dots?source.points:[]){
  const h=lift(p)
  if(!h[2])excluded.push({point:p,direction:h})
  else if(Math.max(Math.abs(h[0]),Math.abs(h[1]))<=limit*Math.abs(h[2]))points.push(plane(h))
 }
 for(const path of source.lines||[]){
  const lifted=path.map(lift)
  for(const sign of [1,-1]){
   let run
   for(let i=1;i<lifted.length;i++){
    const a=lifted[i-1],b=lifted[i]
    let lo=0,hi=1
    for(const axis of [0,1])for(const side of [1,-1]){
     const p=limit*sign*a[2]+side*a[axis],q=limit*sign*b[2]+side*b[axis]
     if(p<0&&q<0)hi=-1
     else if(p<0)lo=Math.max(lo,p/(p-q))
     else if(q<0)hi=Math.min(hi,p/(p-q))
    }
    if(lo>=hi){run=null;continue}
    if(!run||lo>0){
     run=[plane(mix(a,b,lo))]
     lines.push(run)
    }
    run.push(plane(mix(a,b,hi)))
    if(hi<1)run=null
   }
  }
 }
 if(lines.some(l=>l.some(p=>!p.every(Number.isFinite))))throw RangeError('Rescale geometry near the horizon')
 return {flat:true,points,dots:!!points.length,lines,excluded}
}
