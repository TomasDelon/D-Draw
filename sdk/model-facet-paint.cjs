// Feed individual cells to the existing painter so depth sorting retains
// their material association. Only calibrated plots pay for the expansion.
module.exports=function facetPaint(project){
 return (data,state,...rest)=>{
  const styles={...data.styles},layers={...state},owners=new Map()
  const views=data.views.map(view=>({...view,names:view.names.flatMap(name=>{
   const layer=state[name]
   if(!layer.fieldColors)return [name]
   return layer.faces.map((face,i)=>{
    const id=name+'#'+i
    owners.set(id,name)
    styles[id]={...styles[name],color:layer.fieldColors[i],opacity:1}
    layers[id]={...layer,faces:[face]}
    return id
   })
  })}))
  const result=project({...data,styles,views},layers,...rest)
  for(const {attrs} of result){
   const id=attrs['data-object']
   if(owners.has(id)){
    attrs['data-object']=owners.get(id)
    attrs['data-cell']=id.split('#')[1]
   }
  }
  return result
 }
}
