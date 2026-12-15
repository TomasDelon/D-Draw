// The depth stage calls inspect immediately before painting one view.
// Use the same projected triangles for the fill, the grid and the marks.
module.exports=function mixed(stage,raw,partition,visibility,depth,paint){
 const edges=new WeakMap(),oversized=new WeakMap()
 let view
 function grid(name){
  const faces=view.state[name].faces
  let lines=edges.get(faces)
  if(!lines){
   const seen=new Set()
   lines=[]
   for(const face of faces){
    let a=face.at(-1),x=a.join(',')
    for(const b of face){
     const y=b.join(','),key=x<y?x+';'+y:y+';'+x
     if(!seen.has(key)){seen.add(key);lines.push([a,b])}
     a=b;x=y
    }
   }
   edges.set(faces,lines)
  }
  return view.visible.paths(lines,name)
 }
 const ordered=partition(raw,()=>({paths:(_,name)=>grid(name)}),depth)
 function inspect(index,meshes,balls,project){
  const kinds=new Set(meshes.map(([id])=>view.styles[id].fill))
  view.mixed=kinds.has('glass')&&kinds.has('shaded')&&[...kinds].every(k=>['solid','glass','shaded'].includes(k))
  view.meshes=meshes
  view.visible=visibility(index,meshes,view.mixed?null:balls,project)
  return view.visible
 }
 // Combine consecutive opaque polygons only in the same winding. Otherwise
 // overlapping faces can cancel in SVG or lose a layer of transparency.
 function assemble(layers){
  const rear=[],rest=[]
  let last,sign
  for(const layer of layers){
   const a=layer.attrs
   if(a['data-depth']==='rear'){rear.push(layer);continue}
   if(a['data-facet']!==undefined&&a['fill-opacity']===1){
    const p=a.d.slice(1,-1).split('L').map(s=>s.split(' ').map(Number))
    let area=0,q=p.at(-1)
    for(const r of p){area+=q[0]*r[1]-q[1]*r[0];q=r}
    if(last&&last.fill===a.fill&&last['data-object']===a['data-object']&&sign===Math.sign(area)){
     last.d+=a.d
     continue
    }
    last=a;sign=Math.sign(area)
   }else last=null
   rest.push(layer)
  }
  return rear.concat(rest)
 }
 function render(data,state,camera,phase,clip){
  if(!view.mixed)return raw(data,state,camera,phase,clip)
  view.mixed=false
  const layers=view.meshes,key=layers[0][1],prior=oversized.get(key)
  if(!prior||prior.length!==layers.length||layers.some(([,faces],i)=>faces!==prior[i][1])){
   try{return assemble(ordered(data,state,camera,phase,clip))}
   catch(error){
    if(!(error instanceof RangeError&&/^Split paint /.test(error.message)))throw error
    oversized.set(key,layers)
   }
  }
  // An oversized partition still needs the correct wire visibility.
  return assemble(raw({...data,balls:null},state,camera,phase,()=>grid))
 }
 const flatOrder=paint&&((shapes,...args)=>shapes.some(s=>s.attrs["data-facet"]!==undefined)?shapes:paint(shapes,...args))
 const draw=stage(render,inspect,depth,flatOrder)
 return (data,state,camera,phase,clip)=>{
  view={styles:data.styles,state}
  return draw(data,state,camera,phase,clip)
 }
}
