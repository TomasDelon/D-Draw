// Serialized projection functions from 138d3bf, retained only for byte-exact revision recovery.
exports.visibility=function visibility(depth,meshes,balls,project){
 const spheres=[],triangles=[]
 for(const item of meshes){
  const ball=balls?.[item[0]]
  if(!ball){triangles.push(item);continue}
  const {center:[x,y,z],radius}=ball,p=project(ball.center)
  const r2=project([x+radius,y,z]).reduce((sum,v,i)=>sum+(v-p[i])**2,0)
  spheres.push({p,r2})
 }
 const query=triangles.length?depth(triangles,project,true):null
 function intervals(a,b,arc,host,start,end){
  const spans=query?query(a,b,host,start,end):[]
  for(const {p,r2} of spheres){
   const x=a[0]-p[0],y=a[1]-p[1],z=a[2]-p[2]
   const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2]
   const ends=[0,1],eps=Math.max(r2*1e-7,.0008*Math.sqrt(r2))
   function cut(t){if(t>0&&t<1)ends.push(t)}
   function roots(A,B,C){
    const disc=B*B-A*C
    if(!A||disc<=0)return
    const d=Math.sqrt(disc)
    cut((-B-d)/A);cut((-B+d)/A)
   }
   const shell=arc&&Math.abs(x*x+y*y+z*z-r2)<eps&&Math.abs((x+u)**2+(y+v)**2+(z+w)**2-r2)<eps
   if(shell){if(w)cut(-z/w)}
   else{
    roots(u*u+v*v,x*u+y*v,x*x+y*y-r2)
    roots(u*u+v*v+w*w,x*u+y*v+z*w,x*x+y*y+z*z-r2)
   }
   ends.sort((a,b)=>a-b)
   for(let i=1;i<ends.length;i++){
    const l=ends[i-1],r=ends[i],t=(l+r)/2
    const h2=r2-(x+u*t)**2-(y+v*t)**2
    if(shell?z+w*t< -1e-7:h2>0&&z+w*t<Math.sqrt(h2)-1e-6)spans.push([l,r])
   }
  }
  return spans
 }
 function hidden(p,host){
  const q=project(p)
  return intervals(q,q,true,host,p,p).length>0
 }
 function paths(lines,host){
  const d={front:'',rear:''}
  for(const line of lines){
   let last,key,a,prior
   for(const p of line){
    const b=project(p)
    if(a){
     const spans=intervals(a,b,line.length>2,host,prior,p)
     const xy=t=>+(a[0]+t*(b[0]-a[0])).toFixed(2)+' '+(+(a[1]+t*(b[1]-a[1])).toFixed(2))
     function emit(side,l,r){
      if(r-l<1e-8)return
      const start=xy(l),end=xy(r)
      if(start===end)return
      d[side]+=(key===side&&last===start?'':'M'+start)+'L'+end
      last=end;key=side
     }
     let end=0
     for(const [l,r] of spans.sort((x,y)=>x[0]-y[0])){
      emit('front',end,l)
      emit('rear',Math.max(l,end),r)
      end=Math.max(end,r)
     }
     emit('front',end,1)
    }
    a=b;prior=p
   }
  }
  return d
 }
 return {paths,hidden}
}
exports.stage=function stageDepth(render,visibility,meshDepth,paint){
 return function project(data,state,camera,phase,depth){
  const [a,b]=camera,c=Math.cos(a),s=Math.sin(a),C=Math.cos(b),S=Math.sin(b)
  const result=[]
  for(const [index,view] of data.views.entries()){
   const {names,center,scale}=view
   const meshes=[]
   const styles={...data.styles}
   for(const name of names){
    const l=state[name],style=styles[name]
    if(style.fill==='highlight')styles[name]={...style,fill:'solid'}
    if(view.flat||!l.faces.length||style.fill==='wire')continue
    if(data.stages.some(st=>st.name===name&&(st.op==='fade'?phase>=st.b:phase<=st.a)))continue
    meshes.push([name,l.faces])
   }
   const pos=([x,y,z])=>{
    x-=center[0];y-=center[1];z-=center[2]
    const u=c*x+s*y
    return [view.cx+scale*(c*y-s*x),190+scale*(S*u-C*z),scale*(C*u+S*z)]
   }
   const visible=meshes.length&&visibility(meshDepth,meshes,data.balls,pos)
   const start=result.length
   const local={...data,styles,views:[view],offsets:data.offsets??={}}
   const shapes=render(local,state,camera,phase,depth)
   const dots={},heads={},outlines=[]
   for(const shape of shapes){
    const {tag,attrs}=shape,name=attrs['data-object'],layer=state[name]
    if(attrs['data-handle']!==undefined)attrs['data-handle']=index
    if(visible&&layer){
     if(meshes.length>1&&tag==='path'&&layer.faces.length===1&&attrs.fill!=='none'&&attrs.stroke&&attrs.stroke!=='none'&&attrs['data-shade']===undefined){
      const face=layer.faces[0],parts=visible.paths([[...face,face[0]]])
      for(const side of ['rear','front'])if(parts[side]){
       outlines.push({tag,attrs:{'data-object':name,'data-depth':side,d:parts[side],fill:'none',
        stroke:attrs.stroke,'stroke-width':Math.max(.85,attrs['stroke-width']),opacity:attrs.opacity,
        'stroke-opacity':side==='rear'?.2:.72,...side==='rear'?{'stroke-dasharray':'3 4'}:{}}})
      }
      attrs.stroke='none'
     }
     if(tag==='path'&&layer.lines.length&&attrs.fill==='none'&&!attrs['data-depth']){
      const paths=visible.paths(layer.lines,data.hosts?.[name])
      for(const side of ['rear','front'])if(paths[side]){
       const style=side==='rear'?{'stroke-opacity':.36,'stroke-dasharray':'4 4'}:{}
       result.push({tag,attrs:{'data-object':name,'data-depth':side,...attrs,d:paths[side],'pointer-events':'none',...style}})
      }
      continue
     }
     let point
     if(tag==='circle'&&attrs['data-handle']===undefined&&layer.dots.length){
      const i=dots[name]??0
      point=layer.dots[i];dots[name]=i+1
     }else if(tag==='path'&&layer.arrow&&attrs.fill!=='none'&&!attrs.stroke){
      const i=heads[name]??0
      point=layer.lines[i]?.at(-1);heads[name]=i+1
     }
     if(point){
      const rear=visible.hidden(point,data.hosts?.[name])
      attrs['data-depth']=rear?'rear':'front'
      if(rear)attrs.opacity=(attrs.opacity??1)*.36
     }
    }
    result.push(shape)
   }
   if(paint&&meshes.length>1&&meshes.every(([,faces])=>faces.length===1))
    result.push(...paint(result.splice(start),state,pos))
   result.push(...outlines)
  }
  return result
 }
}
exports.view=function projectCurrent({layers,center,scale,colors,motion,phase,tracks,hosts},{azimuth:a,elevation:b},visibility,depth){
 const c=Math.cos(a),s=Math.sin(a),C=Math.cos(b),S=Math.sin(b)
 const pos=([x,y,z])=>{
  x-=center[0];y-=center[1];z-=center[2]
  const u=c*x+s*y
  return [320+scale*(c*y-s*x),190+scale*(S*u-C*z),C*u+S*z]
 }
 const xy=p=>+p[0].toFixed(2)+' '+(+p[1].toFixed(2))
 const d=line=>'M'+line.map(xy).join('L')
 const faces=[],paths=[]
 const visible=visibility&&visibility(depth,layers.filter(l=>l.faces.length).map(l=>[l.name,l.faces]),null,p=>{
  const [x,y,z]=pos(p)
  return [x,y,z*scale]
 })
 function cue(name,p){
  if(!visible)return ''
  return ' data-object="'+name+'" '+(visible.hidden(p,hosts?.[name])?'data-depth="rear" opacity=".36"':'data-depth="front"')
 }
 layers.forEach(({lines,faces:mesh,dots,arrow,graph,name,colors:paint,frames,implicit},i)=>{
  const color=colors[i%colors.length]
  for(const [j,face] of mesh.entries()){
   const points=face.map(pos)
   const z=points.reduce((v,p)=>v+p[2],0)/points.length
   let shade=0
   if(implicit){
    const [[x,y,h],[u,v,k],[l,m,n]]=points
    const ax=u-x,ay=v-y,az=(k-h)*scale,bx=l-x,by=m-y,bz=(n-h)*scale
    const X=ay*bz-az*by,Y=az*bx-ax*bz,Z=ax*by-ay*bx
    const magnitude=Math.hypot(X,Y,Z)
    if(!magnitude)continue
    shade=1+Math.round(9*Math.abs(.36*X+.48*Y-.8*Z)/magnitude)
   }
   const back=points.reduce((v,[x,y],i)=>{const q=points[(i+1)%points.length];return v+x*q[1]-y*q[0]},0)<0
   faces.push({z,back,d:d(points)+'Z',color:paint?.[j]??color,opaque:!!paint,shade})
  }
  if(lines.length){
   const path=lines.filter(l=>l.length>1).map(l=>d(l.map(pos))).join('')
   if(motion&&frames){
    const keys=frames.concat(frames.slice(0,-1).reverse())
    const values=keys.map(lines=>lines.map(l=>d(l.map(pos))).join('')).join(';')
    paths.push('<path fill="none" stroke="'+color+'" stroke-width="1.6" d="'+path+'"><animate attributeName="d" values="'+values+'" dur="6s" repeatCount="indefinite"/></path>')
   }else{
    const reveal=motion&&!tracks,amount=phase===undefined||tracks?1:Math.max(0,Math.min(1,phase/.7,(1-phase)/.15))
    const sample=amount===1?'':' pathLength="1" stroke-dasharray="1 1" stroke-dashoffset="'+(1-amount)+'"'
    const split=visible?.paths(lines,hosts?.[name])
    if(split?.rear){
     const fade=reveal?'<animate attributeName="stroke-opacity" values="0;.36;.36;0" keyTimes="0;.7;.85;1" dur="6s" repeatCount="indefinite"/>':''
     paths.push('<path data-object="'+name+'" data-depth="rear" fill="none" stroke="'+color+'" stroke-width="'+(lines.length>6?1.35:2.1)+'" stroke-opacity="'+.36*amount+'" stroke-dasharray="4 4" d="'+split.rear+'">'+fade+'</path>')
    }
    if(!split||split.front)paths.push('<path '+(visible?'data-object="'+name+'" data-depth="front" ':'')+'fill="none" stroke="'+color+'" stroke-width="'+(lines.length>6?1.35:2.1)+'" d="'+(split?split.front:path)+'"'+sample+(reveal?' pathLength="1" stroke-dasharray="1 1"><animate attributeName="stroke-dashoffset" values="1;0;0;1" keyTimes="0;.7;.85;1" dur="6s" repeatCount="indefinite"/></path>':'/>'))
   }
  }
  if(arrow)for(const line of lines){
   const [[x,y],[u,v]]=line.map(pos),length=Math.hypot(u-x,v-y)
   if(length>0){
    const h=Math.min(10,length*.3)
    const dx=(u-x)/length,dy=(v-y)/length
    paths.push('<path'+cue(name,line[1])+' fill="'+color+'" d="'+d([[u,v],[u-h*dx+.42*h*dy,v-h*dy-.42*h*dx],[u-h*dx-.42*h*dy,v-h*dy+.42*h*dx]])+'Z"/>')
   }
  }
  for(const p of dots){
   const [x,y]=pos(p)
   if(graph)paths.push('<circle data-point="'+name+'" cx="'+x+'" cy="'+y+'" r="13" fill="transparent" style="cursor:grab"/>')
   paths.push('<circle'+cue(name,p)+' pointer-events="none" cx="'+x+'" cy="'+y+'" r="3.5" fill="'+color+'"/>')
  }
 })
 // Batch contiguous translucent facets of the same material.
 const groups=[]
 for(const f of faces.sort((p,q)=>p.z-q.z)){
  if(groups.at(-1)?.color!==f.color||groups.at(-1).shade!==f.shade||groups.at(-1).back!==f.back)
   groups.push({back:f.back,color:f.color,shade:f.shade,opaque:f.opaque,paths:[]})
  groups.at(-1).paths.push(f.d)
 }
 return groups.map(g=>'<path stroke="'+g.color+'" stroke-width=".55" stroke-opacity="'+(g.shade ? .04 : .46)+'"  fill="'+g.color+'" fill-opacity="'+(g.opaque?1:g.shade ? .08+g.shade*.044 : .17)+'"  d="'+g.paths.join('')+'"/>').join('')+paths.join('')
}
