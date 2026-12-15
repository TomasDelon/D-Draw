// This wrapper is serialized only for scenes using explicitly anchored symbols.
module.exports=function markProject(project){
 return (data,...args)=>{
  const shapes=project(data,...args)
  for(const s of shapes){
   const a=s.attrs,name=a['data-object']
   if(s.tag==='text'&&data.pinned.includes(name)){
    s.tag='use'
    delete s.text
    s.attrs={'data-object':name,href:'#dd-mark-'+name,x:a.x,y:a.y,color:a.fill,opacity:a.opacity,'pointer-events':'none'}
   }
   if(s.tag==="circle"&&a["data-handle"]!==undefined&&data.grip)a.r=data.grip
   if(s.tag==="circle"&&name===data.handle&&a.r===4)a.r=5.5
  }
  return shapes
 }
}
