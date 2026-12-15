// The same projector and object state feed the overview and each detail view.
module.exports=function inset(project){
 return (data,state,...args)=>{
  if(!data.views.some(v=>v.detail))return project(data,state,...args)
  const views=data.views.map(v=>v.detail?{...v,names:[]}:v)
  const shapes=project({...data,views},state,...args)
  for(const view of data.views){
   if(!view.detail)continue
   const {focus,radius,clip}=view.detail
   const center=state[focus].dots[0]
   if(!center)continue
   const zoom={...view,center,scale:162/radius}
   for(const shape of project({...data,handle:null,views:[zoom]},state,...args)){
    shape.attrs['clip-path']='url(#'+clip+')'
    shapes.push(shape)
   }
  }
  return shapes
 }
}
