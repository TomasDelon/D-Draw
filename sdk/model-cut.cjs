function lift({n,d,u,v},x,y){
 return n.map((s,i)=>s*d+x*u[i]+y*v[i])
}
module.exports=function cut(op,a,{get,number,mesh}){
 if(op==='mercator'||op==='mapScale'||op==='graticule'){
  const rad=Math.PI/180
  const project=(x,y)=>{
   if(!(Math.abs(y)<90))throw RangeError('Use latitude strictly within ±90 degrees')
   return [x*rad,Math.asinh(Math.tan(y*rad)),0]
  }
  const lines=[]
  if(op==='graticule'){
   const step=number(a[0])
   if(a.length!==1||step<5||step>60||180%step)throw RangeError('Choose an angular step dividing 180, from 5 to 60')
   for(let x=-180;x<=180;x+=step)lines.push([project(x,-80),project(x,80)])
   for(let y=0;y<=80;y+=step)for(const v of y?[y,-y]:[0])lines.push([project(-180,v),project(180,v)])
   return {flat:true,lines}
  }
  const G=get(a[0])
  if(a.length!==1||!G.flat)throw TypeError('Use longitude and latitude in degrees')
  const wrap=x=>x-360*Math.floor((x+180)/360)
  if(op==='mapScale'){
   if(G.points?.length!==1)throw TypeError('Use one longitude and latitude point')
   const [x,y]=G.points[0],p=project(wrap(x),y),factor=1/Math.cos(y*rad)
   return {flat:true,dots:true,points:[p],factor,caption:{point:p,text:'×'+Number(factor.toPrecision(3))}}
  }
  if(!G.lines?.length)throw TypeError('Expected a longitude and latitude path')
  for(const path of G.lines){
   let last,part=[]
   for(const [lon,y] of path){
    const x=wrap(lon)
    if(last&&Math.abs(x-last[0])>180){
     const edge=x<last[0]?180:-180
     const f=(edge-last[0])/(x+2*edge-last[0]),lat=last[1]+f*(y-last[1])
     if(f>0)part.push(project(edge,lat))
     if(part.length>1)lines.push(part)
     part=f<1?[project(-edge,lat)]:[]
    }
    part.push(project(x,y));last=[x,y]
   }
   if(part.length>1)lines.push(part)
  }
  return {flat:true,lines}
 }
 if(op==='offsetMesh'){
  const source=get(a[0]),plane=get(a[1]).plane,d=number(a[2])
  if(a.length!==3||!plane)throw TypeError('Use offsetMesh(surface,plane,distance)')
  return {faces:mesh(source).map(face=>face.map(p=>p.map((x,i)=>x+d*plane.n[i])))}
 }
 if(op==='transect'){
  const [A,B,...layers]=a.map(get)
  if([A,B].some(p=>!p.dots||p.points.length!==1||!p.flat)||layers.length<2||layers.length>12||layers.some(g=>!g.f))
   throw TypeError('Use two planar points and 2 to 12 ordered height graphs')
  const [x,y]=A.points[0],[u,v]=B.points[0],length=Math.hypot(u-x,v-y)
  if(!length)throw RangeError('Choose distinct transect endpoints')
  const rows=Array.from({length:129},(_,i)=>{
   const t=i/128,X=x+t*(u-x),Y=y+t*(v-y)
   const z=layers.map(g=>{
    if(Math.min(X,Y)<g.lo||Math.max(X,Y)>g.hi)throw RangeError('Keep the transect inside each graph domain')
    return g.f(X,Y)
   })
   if(z.some((value,j)=>!Number.isFinite(value)||j&&value<=z[j-1]))throw RangeError('Check interface order at station '+i)
   return [length*t,...z]
  })
  return {rows,length,origin:[x,y],direction:[(u-x)/length,(v-y)/length]}
 }
 if(op==='stratum'||op==='cutWall'){
  const {rows,origin,direction}=get(a[0]),flat=op==='stratum'
  if(!direction||!rows||a.length!==2&&!(a.length===1&&!flat))throw TypeError('Expected a transect')
  const last=rows[0].length-2,k=a.length===2?number(a[1]):1
  if(!Number.isInteger(k)||k<1||k>last)throw RangeError('Choose a layer from 1 to '+last)
  const at=(i,j)=>{
   const x=rows[i][0],z=rows[i][j]
   return flat?[x,z,0]:[origin[0]+x*direction[0],origin[1]+x*direction[1],z]
  }
  const faces=[]
  for(let j=k;j<=(a.length===2?k:last);j++){
   const lower=rows.map((_,i)=>at(i,j))
   const upper=rows.map((_,i)=>at(i,j+1))
   faces.push(lower.concat(upper.reverse()))
  }
  return {flat,faces}
 }
 if(op==='fieldSlice'){
  const F=get(a[0]),P=get(a[1]),size=number(a[2])
  if(a.length!==3||!F.field||!P.plane||!Number.isInteger(size)||size<2||size>64)
   throw TypeError('Use fieldSlice(scalar field, plane, subdivisions from 2 to 64)')
  const [p,q]=P.faces[0],extent=Math.hypot(...p.map((v,i)=>v-q[i]))/2
  const coord=i=>extent*(2*i/size-1)
  const rows=Array.from({length:size+1},(_,j)=>Array.from({length:size+1},(_,i)=>{
   const x=coord(i),y=coord(j)
   const z=F.field(...lift(P.plane,x,y))
   if(!Number.isFinite(z))throw RangeError('Field undefined on this slice')
   return [x,y,z]
  }))
  const faces=[]
  for(let j=1;j<=size;j++)for(let i=1;i<=size;i++)faces.push([rows[j-1][i-1],rows[j-1][i],rows[j][i],rows[j][i-1]])
  return {faces,rows,extent,slicePlane:P.plane}
 }
 if(op==='onSlice'){
  const S=get(a[0]),C=get(a[1])
  if(a.length!==2||!S.slicePlane||!C.lines||!C.flat)throw TypeError('Use onSlice(slice,planar lines)')
  return {lines:C.lines.map(line=>line.map(([x,y])=>lift(S.slicePlane,x,y)))}
 }
 if(op==='profileAt'){
  const {rows,extent}=get(a[0]),y=number(a[1])
  if(a.length!==2||!rows||!extent||Math.abs(y)>extent)throw RangeError('Choose a row within the slice extent')
  const index=(y/extent+1)*(rows.length-1)/2,j=Math.min(rows.length-2,Math.floor(index))
  return {flat:true,lines:[rows[j].map(([x,,z],i)=>[x,z+(index-j)*(rows[j+1][i][2]-z),0])]}
 }
}
