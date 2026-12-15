// Wrap only scenes with endpoint annotations. Include the same adapter in
// standalone playback, so dragging never changes interval membership.
module.exports=function endpoints(project){
 return (data,...args)=>{
  const shapes=project(data,...args),indices=new Map(),groups=new Map()
  for(const [index,{tag,attrs}] of shapes.entries()){
   const id=attrs['data-object'],marks=data.styles[id]?.endpoints
   if(!marks||tag!=='circle'||attrs['data-handle']!==undefined)continue
   const i=indices.get(id)||0
   const closed=marks[i%marks.length]
   indices.set(id,i+1)
   attrs['data-endpoint']=closed?'closed':'open'
   if(!groups.has(id))groups.set(id,{slots:[],open:[],closed:[]})
   const group=groups.get(id)
   group.slots.push(index)
   group[closed?'closed':'open'].push(shapes[index])
   attrs.stroke=attrs.fill
   attrs['stroke-width']=1.7
   if(!closed)attrs.fill=data.bg
  }
  // The included value wins when both branches meet at the same coordinate.
  for(const {slots,open,closed} of groups.values()){
   const ordered=open.concat(closed)
   slots.forEach((slot,i)=>shapes[slot]=ordered[i])
  }
  return shapes
 }
}
