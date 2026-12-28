'use strict'
// Time is an independent coordinate. The stored solution survives every camera change.
function spatial(base,data,trig=Math){
 const {paths,camera}=data
 let project
 function operation(op,a){
  if(op==='camera'){
   const [yaw,pitch]=a,[scale,x0,y0,z0,cx,cy]=camera
   const c=trig.cos(yaw),s=trig.sin(yaw),p=trig.sin(pitch),q=trig.cos(pitch)
   project=([x,y,z])=>{
    x-=x0;y-=y0;z-=z0
    const v=x*s+y*c
    return [cx+scale*(x*c-y*s),cy+scale*(v*p-z*q),v*q+z*p]
   }
   return 0
  }
  if(op==='projection')return project(a)[a[3]]
  if(op==='sampleAt'||op==='slice'){
   const [id,t,k]=a,{points,start,step}=paths[id],n=points.length-1
   const index=u=>Math.max(0,Math.min(n,(u-start)/step))
   const at=u=>{
    const i=Math.min(n-1,Math.floor(u))
    return points[i].map((x,j)=>x+(u-i)*(points[i+1][j]-x))
   }
   if(op==='sampleAt')return at(index(t))[k]
   const l=index(t),h=index(k)
   if(h<l||h-l>256)throw RangeError('Expected an ordered slice of at most 256 intervals')
   const line=[project(at(l))]
   for(let i=Math.floor(l)+1;i<h;i++)line.push(project(points[i]))
   line.push(project(at(h)))
   return path(line)
  }
  if(op==='pen')return a[2]?(a[3]?'L':'M')+xy(a):''
  return base(op,a)
 }
 const xy=p=>Math.round(p[0]*100)/100+','+Math.round(p[1]*100)/100
 const path=ps=>'M'+ps.map(xy).join('L')
 operation.layer=(id,gain)=>{
  const layer=data.layers[id],rows=[]
  if(layer.path!==undefined){
   const {points}=paths[layer.path],{first,last,stride,style}=layer
   const [width,low,high,hue,span,alpha,slope,min,max,sat,light]=style
   for(let i=first;i<last;i+=stride){
    const pts=points.slice(i,Math.min(last,i+stride)+1).map(project)
    const mid=Math.floor((pts.length-1)/2),z=pts[mid][2]
    const f=Math.max(0,Math.min(1,(points[i+mid][2]-low)/(high-low)))
    rows.push({z,d:path(pts),stroke:'hsl('+Math.round(hue+span*f)+','+sat+'%,'+light+'%)',opacity:Math.max(min,Math.min(max,alpha+slope*z)).toFixed(3),'stroke-width':width,fill:'none'})
   }
  }else{
   const {x,y,h,cols,u,v,style}=layer
   const [lx,ly,lz,range,hue,shift,sat,ambient,diffuse,bias,thin,bold,alpha,wire,accent]=style
   const points=x.map((a,i)=>project([a,y[i],h[i]*gain]))
   for(let i=0;i<x.length-cols;i++){
    const j=i%cols
    if(j===cols-1)continue
    const k=i+cols+1,a=points[i],b=points[i+1],c=points[k],d=points[k-1]
    const X=c[0]-a[0],Y=c[1]-a[1],Z=c[2]-a[2],U=d[0]-b[0],V=d[1]-b[1],W=d[2]-b[2]
    const nx=Y*W-Z*V,ny=Z*U-X*W,nz=X*V-Y*U
    const light=Math.min(1,Math.abs(lx*nx+ly*ny+lz*nz)/(Math.hypot(nx,ny,nz)||1))
    const f=gain*(h[i]+h[k])/(2*range)
    const color='hsl('+Math.round(hue+shift*f)+','+sat+'%,'+Math.round(ambient+diffuse*light+bias*f)+'%)'
    const z=(a[2]+b[2]+c[2]+d[2])/4
    rows.push({z,d:path([a,b,c,d])+'Z',fill:color,stroke:color,'stroke-width':.85,opacity:1})
    function edge(style,p,q){
     if(style)rows.push({z,d:path([p,q]),stroke:style===2?accent:wire,'stroke-width':style===2?bold:thin,opacity:style===2?1:alpha,fill:'none'})
    }
    edge(u[j],a,d);edge(v[Math.floor(i/cols)+1],d,c)
   }
  }
  return rows.sort((a,b)=>a.z-b.z)
 }
 return operation
}
module.exports=spatial

// Preserve the embedded player of existing unscheduled spatial revisions.
module.exports.player=scheduled=>scheduled?String(spatial):
 String(spatial).replace('base,data,trig=Math','base,data').replaceAll('trig.','Math.')
