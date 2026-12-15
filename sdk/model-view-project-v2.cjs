// Frozen projection for historical SVG recovery.
module.exports=function projectCurrent({layers,center,scale,colors,motion,phase,tracks},{azimuth:a,elevation:b}){
 const c=Math.cos(a),s=Math.sin(a),C=Math.cos(b),S=Math.sin(b)
 const pos=([x,y,z])=>{
  x-=center[0];y-=center[1];z-=center[2]
  const u=c*x+s*y
  return [320+scale*(c*y-s*x),190+scale*(S*u-C*z),C*u+S*z]
 }
 const xy=p=>+p[0].toFixed(2)+' '+(+p[1].toFixed(2))
 const d=line=>'M'+line.map(xy).join('L')
 const faces=[],paths=[]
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
    paths.push('<path fill="none" stroke="'+color+'" stroke-width="'+(lines.length>6?1.35:2.1)+'" d="'+path+'"'+sample+(reveal?' pathLength="1" stroke-dasharray="1 1"><animate attributeName="stroke-dashoffset" values="1;0;0;1" keyTimes="0;.7;.85;1" dur="6s" repeatCount="indefinite"/></path>':'/>'))
   }
  }
  if(arrow){
   const [[x,y],[u,v]]=lines[0].map(pos),length=Math.hypot(u-x,v-y)
   if(length>0){
    const h=Math.min(10,length*.3)
    const dx=(u-x)/length,dy=(v-y)/length
    paths.push('<path fill="'+color+'" d="'+d([[u,v],[u-h*dx+.42*h*dy,v-h*dy-.42*h*dx],[u-h*dx-.42*h*dy,v-h*dy+.42*h*dx]])+'Z"/>')
   }
  }
  for(const p of dots){
   const [x,y]=pos(p)
   if(graph)paths.push('<circle data-point="'+name+'" cx="'+x+'" cy="'+y+'" r="13" fill="transparent" style="cursor:grab"/>')
   paths.push('<circle pointer-events="none" cx="'+x+'" cy="'+y+'" r="3.5" fill="'+color+'"/>')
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
