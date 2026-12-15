// Wrap the ordinary stage only for scenes that opt into depth-aware materials.
// This function is also embedded in the standalone SVG.
module.exports=function optics(base){
 const connectivity=new WeakMap()
 function index(faces){
  if(connectivity.has(faces))return connectivity.get(faces)
  const ids=new Map(),vertices=[]
  const polygons=faces.map(face=>face.map(p=>{
   const k=p.join(',')
   if(!ids.has(k)){ids.set(k,vertices.length);vertices.push(p)}
   return ids.get(k)
  }))
  const result={vertices,polygons}
  connectivity.set(faces,result)
  return result
 }
 return function render(data,state,camera,phase,depth){
  const [a,b]=camera,c=Math.cos(a),s=Math.sin(a),C=Math.cos(b),S=Math.sin(b)
  const reduced={...state},surfaces=[],edges=[],curves=[]
  for(const view of data.views){
   if(view.flat)continue
   const {center,scale,names}=view
   const project=([x,y,z])=>{
    x-=center[0];y-=center[1];z-=center[2]
    const u=c*x+s*y
    return [view.cx+scale*(c*y-s*x),190+scale*(S*u-C*z),scale*(C*u+S*z)]
   }
   const meshes=[],lines=[],shaded=[]
   for(const name of names){
    const l=state[name],style=data.styles[name]
    if(style.fill==='shaded'&&l.faces.length){
     const light=data.light||[-.36,-.48,.8]
     const rgb=style.color.slice(1).match(/../g).map(v=>parseInt(v,16))
     const palette=Array.from({length:16},(_,i)=>'#'+rgb.map(ch=>Math.min(255,Math.round(ch*(.4+.044*i))).toString(16).padStart(2,'0')).join(''))
     const {vertices,polygons}=index(l.faces)
     const points=vertices.map(project)
     const xy=points.map(p=>Math.round(p[0]*100)/100+' '+Math.round(p[1]*100)/100)
     for(const face of polygons){
      const p=points[face[0]],q=points[face[1]],r=points[face[2]]
      const [x,y,z]=q.map((v,i)=>v-p[i]),[u,v,w]=r.map((v,i)=>v-p[i])
      const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u,len=Math.hypot(nx,ny,nz)
      if(!len)continue
      const level=Math.round(15*Math.abs(nx*light[0]+ny*light[1]+nz*light[2])/len)
      let zsum=0,d='M',left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity
      for(let j=0;j<face.length;j++){
       const point=points[face[j]]
       zsum+=point[2];d+=(j?'L':'')+xy[face[j]]
       left=Math.min(left,point[0]);right=Math.max(right,point[0])
       top=Math.min(top,point[1]);bottom=Math.max(bottom,point[1])
      }
      shaded.push({name,level,fill:palette[level],z:zsum/face.length,d:d+'Z',
       left:Math.floor((left-1)/4),right:Math.floor((right+1)/4),
       top:Math.floor((top-1)/4),bottom:Math.floor((bottom+1)/4)})
     }
     reduced[name]={...l,faces:[]}
    }else if(style.fill==='glass'&&l.faces.length){
     meshes.push([name,l.faces])
     reduced[name]={...l,faces:[]}
    }else if(style.fill==='highlight'&&l.lines.length){
     const segments=[]
     for(const line of l.lines)for(let i=1;i<line.length;i++)segments.push([line[i-1],line[i]])
     lines.push([name,segments])
    }
   }
   // Every facet paints after all earlier facets touching its padded tiles.
   // Disjoint facets in a band can share a path without changing paint order.
   const tiles=[],bands=[]
   for(const f of shaded.sort((p,q)=>p.z-q.z)){
    let band=0
    for(let i=f.left;i<=f.right;i++)for(let j=f.top;j<=f.bottom;j++)
     band=Math.max(band,tiles[i*128+j]||0)
    const row=bands[band]??=new Map(),key=f.name+':'+f.level
    const existing=row.get(key)
    if(existing)existing.d+=f.d
    else row.set(key,f)
    for(let i=f.left;i<=f.right;i++)for(let j=f.top;j<=f.bottom;j++)tiles[i*128+j]=band+1
   }
   for(const row of bands)for(const f of row.values())
    surfaces.push({tag:'path',attrs:{'data-object':f.name,'data-shade':f.level,d:f.d,fill:f.fill,stroke:f.fill,'stroke-width':.55}})
   if(!meshes.length)continue
   const visible=depth(meshes.concat(lines),project)
   const xy=p=>+p[0].toFixed(2)+' '+(+p[1].toFixed(2))
   for(const [name,faces] of meshes){
    const {color,width,opacity}=data.styles[name]
    const ball=data.balls?.[name]
    if(ball){
     const [x,y]=project(ball.center),r=ball.radius*scale
     surfaces.push({tag:'circle',attrs:{'data-object':name,cx:x,cy:y,r,fill:color,'fill-opacity':opacity,stroke:color,'stroke-opacity':.78,'stroke-width':width*.8}})
     // Project smooth latitude and longitude arcs. The camera dot product
     // separates the two hemispheres even when viewed from below.
     const path={front:'',rear:''}
     function ring(at){
      let last,prior
      for(let i=0;i<=96;i++){
       const t=2*Math.PI*i/96,[u,v,w]=at(t),axial=c*u+s*v
       const p=[x+r*(c*v-s*u),y+r*(S*axial-C*w),C*axial+S*w]
       if(last){
        const key=p[2]+last[2]<0?'rear':'front'
        path[key]+=(prior===key?'':'M'+xy(last))+'L'+xy(p)
        prior=key
       }
       last=p
      }
     }
     for(let i=0;i<6;i++){
      const u=Math.cos(i*Math.PI/6),v=Math.sin(i*Math.PI/6)
      ring(t=>[u*Math.cos(t),v*Math.cos(t),Math.sin(t)])
     }
     for(let i=-3;i<=3;i++){
      const u=Math.cos(i*Math.PI/8),v=Math.sin(i*Math.PI/8)
      ring(t=>[u*Math.cos(t),u*Math.sin(t),v])
     }
     for(const key of ['rear','front'])edges.push({tag:'path',attrs:{'data-object':name,'data-depth':key,d:path[key],fill:'none',stroke:color,'stroke-opacity':key==='front'?.72:.13,'stroke-width':width*.62}})
     continue
    }
    // Give every projected triangle the same winding to avoid transparent holes.
    let d=''
    for(const face of faces){
     const points=face.map(project)
     if(points.reduce((sum,[x,y],i)=>{const q=points[(i+1)%points.length];return sum+x*q[1]-y*q[0]},0)<0)points.reverse()
     d+='M'+points.map(xy).join('L')+'Z'
    }
    surfaces.push({tag:'path',attrs:{'data-object':name,d,fill:color,'fill-opacity':opacity,stroke:'none'}})
    const paths=visible(name)
    for(const key of ['rear','front'])if(paths[key])edges.push({tag:'path',attrs:{
     'data-object':name,'data-depth':key,d:paths[key],fill:'none',stroke:color,
     'stroke-opacity':key==='front'?.72:.16,'stroke-width':width*.62}})
   }
   for(const [name] of lines){
    const {color,width}=data.styles[name],paths=visible(name)
    const line=state[name].lines[0]
    reduced[name]={...state[name],lines:[],caption:{point:line[Math.floor(line.length/2)]}}
    for(const key of ['rear','front'])if(paths[key])curves.push({tag:'path',attrs:{
     'data-object':name,'data-depth':key,d:paths[key].replace(/L([\d.]+ [\d.]+)M\1(?=L)/g,'L$1'),fill:'none',stroke:color,
     'stroke-width':width,'pointer-events':'none',...key==='rear'?{'stroke-opacity':.45,'stroke-dasharray':'4 4'}:{}}})
   }
  }
  const ordinary=base(data,reduced,camera,phase,depth)
  return [...surfaces,...edges,...ordinary,...curves]
 }
}
