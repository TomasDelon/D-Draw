// Serialized with the projector. All distances are in the stage's SVG coordinates.
module.exports=function track(project){
 const history=new Map()
 return (data,state,...args)=>{
  // The projector knows the exact mathematical anchor, including captions.
  // Request zero offset even when the depth pass projects one panel at a time.
  const offsets={}
  for(const [i,v] of data.views.entries())for(const id of v.names){
   if(data.labels[id]||state[id]?.caption)offsets[i+'-'+id]=offsets['0-'+id]=[0,0]
  }
  const shapes=project({...data,offsets},state,...args)
  if(!shapes.some(s=>s.tag==='text'))return shapes
  const points=[],lines=[],placed=[]
  for(const {tag,attrs:a} of shapes){
   if(a.opacity===0||a['data-handle']!=null)continue
   if(tag==='circle'&&a.r<=15)points.push([a.cx,a.cy,a.r,a['data-object']])
   if(tag!=='path'||!a.d||a['data-shade']!=null||a['data-facet']!=null)continue
   const head=a.fill!=='none'&&!a.stroke
   if(!head&&a.fill!=='none'||head&&a.d.length>180)continue
   let x,y
   for(const hit of a.d.matchAll(/([ML])(-?[.0-9]+) (-?[.0-9]+)/g)){
    const u=+hit[2],v=+hit[3]
    if(head)points.push([u,v,2,a['data-object']])
    if(hit[1]==='L'&&x!==undefined)lines.push([x,y,u,v,a['data-object']])
    x=u;y=v
   }
  }
  const font=Math.max(20,Math.ceil(data.width*11/365))
  let ordinal=0
  for(const shape of shapes){
   if(shape.tag!=='text')continue
   const a=shape.attrs,{x,y}=a,id=a['data-object']
   if(data.pinned?.includes(id))continue
   const panel=data.views.reduce((v,p)=>Math.abs(p.cx-x)<Math.abs(v.cx-x)?p:v)
   const left=panel.cx-data.width/data.views.length/2,right=2*panel.cx-left
   const key=panel.cx+':'+panel.names.join(',')+':'+id,old=history.get(key)
   const w=2+font*.5*Array.from(shape.text).reduce((n,c)=>n+(/[MWΩ]/.test(c)?1:/[ilt1 .]/.test(c)?.4:/[A-ZΑ-Ω]/.test(c)?.8:.62),0)
   const h=font*.55
   const near=lines.filter(([u,v,r,s])=>Math.min(u,r)<x+2*w+32&&Math.max(u,r)>x-2*w-32&&Math.min(v,s)<y+2*h+32&&Math.max(v,s)>y-2*h-32)
   // Test actual segment intersections against the padded rectangle. Long
   // guides cost the same as short ones and cannot skip a corner.
   function assess(dx,dy){
    const u=x+dx,v=y+dy
    const l=u-w-2,r=u+w+2,t=v-h-2,b=v+h+2
    let blocked=l<left+2||r>right-2||t<2||b>378
    const cost=Math.hypot(dx,dy)
    for(const box of placed)if(l<box.r&&r>box.l&&t<box.b&&b>box.t)blocked=true
    for(const [px,py,radius,name] of points){
     if((Math.max(l-px,px-r,0)**2+Math.max(t-py,py-b,0)**2)<(radius+1)**2)blocked=true
     if(name!==id&&Math.hypot(u-px,v-py)<cost-1e-6)blocked=true
    }
    const critical=blocked
    for(const [x0,y0,x1,y1] of near){
     if(Math.max(x0,x1)<l||Math.min(x0,x1)>r||Math.max(y0,y1)<t||Math.min(y0,y1)>b)continue
     const ax=x1-x0,ay=y1-y0
     if(Math.abs(ax*(v-y0)-ay*(u-x0))<=Math.abs(ax)*(h+2)+Math.abs(ay)*(w+2)){blocked=true;break}
    }
    return {dx,dy,l,r,t,b,critical,blocked,cost:cost+(old ? .6*Math.hypot(dx-old.dx,dy-old.dy):0)}
   }
   // Continue along incident rays at endpoints. At a path interior, put
   // the caption on a normal that rotates with its own projected tangent.
   let best
   const sign=ordinal++%2?1:-1
   const point=points.some(p=>p[3]===id&&p[0]===x&&p[1]===y)
   for(const [x0,y0,x1,y1,name] of near){
    const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy)
    if(len<.1)continue
    let u,v
    if(point){
     const end=Math.hypot(x1-x,y1-y)<.1?1:Math.hypot(x0-x,y0-y)<.1?-1:0
     if(!end)continue
     u=end*dx/len;v=end*dy/len
    }else{
     if(name!==id)continue
     const t=((x-x0)*dx+(y-y0)*dy)/(len*len)
     if(t<-.001||t>1.001||Math.hypot(x0+t*dx-x,y0+t*dy-y)>.1)continue
     u=dy/len;v=-dx/len
     if(old&&u*old.dx+v*old.dy<0){u=-u;v=-v}
    }
    const distance=Math.abs(u)*w+Math.abs(v)*h+9
    best=assess(u*distance,v*distance)
    if(!best.blocked)break
   }
   if(!best&&point){
    best=assess(0,sign*(h+9))
    // Preserve the side of a moving point as it passes an unrelated
    // stroke. Never grant this exception at a tip, label or viewport edge.
    if(old&&old.x!==x&&!best.critical&&old.dx===0&&old.dy===best.dy)best.blocked=false
   }
   if(old&&(!best||best.blocked))best=assess(old.dx,old.dy)
   if(!best||best.blocked){
    for(const gap of [8,16]){
     const p=w+gap,q=h+gap
     for(const [dx,dy] of [[p,0],[-p,0],[0,-q],[0,q],[p,-q],[-p,-q],[p,q],[-p,q]]){
      const next=assess(dx,dy)
      if(!next.blocked&&(!best||best.blocked||next.cost<best.cost))best=next
     }
     if(best&&!best.blocked)break
    }
   }
   let chosen=best||assess(0,0)
   if(old&&!chosen.blocked){
    const dx=chosen.dx-old.dx,dy=chosen.dy-old.dy,d=Math.hypot(dx,dy)
    if(d>4){
     // Move around the anchor rather than through it on a side change.
     const r=Math.hypot(old.dx,old.dy),goal=Math.hypot(chosen.dx,chosen.dy)
     if(r>1&&goal>1){
      const theta=Math.atan2(old.dy,old.dx)
      const delta=Math.atan2(old.dx*chosen.dy-old.dy*chosen.dx,old.dx*chosen.dx+old.dy*chosen.dy)
      const angle=theta+Math.max(-3/r,Math.min(3/r,delta))
      const length=r+Math.max(-2,Math.min(2,goal-r))
      chosen=assess(length*Math.cos(angle),length*Math.sin(angle))
     }else chosen=assess(old.dx+dx*4/d,old.dy+dy*4/d)
    }
   }
   history.set(key,{x,dx:chosen.dx,dy:chosen.dy})
   a.x=+(x+chosen.dx).toFixed(2);a.y=+(y+chosen.dy).toFixed(2)
   a['font-size']=font
   if(chosen.critical){a.opacity=0;a['data-deferred']='collision'}
   else if(a.opacity!==0)placed.push(chosen)
  }
  return shapes
 }
}
