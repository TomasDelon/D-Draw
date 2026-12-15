// Wrap the same projection for static output, playback samples and live orbit.
module.exports=function stageDepth(render,visibility,meshDepth,paint){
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
      for(const run of paths.runs){
       result.push({tag,attrs:{'data-object':name,'data-depth':'rear',...attrs,d:run.d,'pointer-events':'none',
        'stroke-opacity':.36,'stroke-dasharray':'4 4','stroke-dashoffset':run.offset}})
      }
      if(paths.front)result.push({tag,attrs:{'data-object':name,'data-depth':'front',...attrs,d:paths.front,'pointer-events':'none'}})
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
