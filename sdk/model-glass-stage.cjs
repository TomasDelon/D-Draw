// Specialize the ordinary per-view depth stage for polygonal glass. It calls
// visibility first, then draws that view. The projection cache holds at most
// one camera for a single spatial panel. Runtime frames never mutate faces.
module.exports=function glassStage(stage,base,visibility,index,paint){
 let current,last,views,angle,cacheable
 function inspect(_,meshes,balls,project){
  if(cacheable&&last&&last.views===views&&last.angle[0]===angle[0]&&last.angle[1]===angle[1]&&
     meshes.length===last.meshes.length&&meshes.every(([id,faces],i)=>id===last.meshes[i][0]&&faces===last.meshes[i][1])){
   current=last.scene
   current.reset()
  }else{
   current=index(meshes,project)
   last=cacheable?{scene:current,views,angle,meshes}:null
  }
  return visibility(()=>current.query,meshes,null,project)
 }
 function render(data,state,camera,phase){
  const scene=current
  current=undefined
  if(!scene)return base(data,state,camera,phase,null)
  const reduced={...state},surfaces=[],edges=[]
  for(const [name,d] of scene.fills){
   const {color,width,opacity}=data.styles[name]
   reduced[name]={...state[name],faces:[]}
   surfaces.push({tag:'path',attrs:{'data-object':name,d,fill:color,'fill-opacity':opacity,stroke:'none'}})
   const paths=scene.edges(name)
   for(const key of ['rear','front'])if(paths[key])edges.push({tag:'path',attrs:{
    'data-object':name,'data-depth':key,d:paths[key],fill:'none',stroke:color,
    'stroke-opacity':key==='front'?.72:.16,'stroke-width':width*.62}})
  }
  return [...surfaces,...edges,...base(data,reduced,camera,phase,null)]
 }
 const draw=stage(render,inspect,null,paint)
 return (data,state,camera,phase)=>{
  views=data.views
  angle=camera
  cacheable=views.filter(v=>!v.flat).length===1
  current=undefined
  return draw(data,state,camera,phase)
 }
}
