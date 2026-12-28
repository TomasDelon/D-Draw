module.exports=function live(data,start,states,initial,project,markup,depth,reflection){
 const root=document.currentScript.ownerSVGElement,group=root.querySelector('[data-stage]')
 let camera=initial,index=-1,drag,frame
 states=states.map(changes=>({...start,...changes}))
 const n=states.length-1
 // The number of disjoint shade batches changes with the camera. Grow
 // and shrink only the affected prefix, retaining the remaining controls.
 const gradients=reflection?Array.from(root.querySelectorAll('defs linearGradient[id^="finish-"]'),node=>({
  node,solid:data.solid&&node.id.startsWith('finish-'+data.solid.name+'-')
 })):[]
 const nodes=Array.from(group.children)
 const spare=[]
 let count=nodes.findIndex(n=>!n.hasAttribute('data-shade'))
 if(count<0)count=nodes.length
 let previous=[]
 function paint(){
  frame=0
  const state=index<0?start:states[index]
  const shapes=project(data,state,camera,index<0?data.initialPhase:index/n,depth)
  if(gradients.length){
   const coords=[]
   for(const {node,solid} of gradients){
    const values=coords[+!!solid]??=reflection(data,camera,solid)
    node.setAttribute('x1',values[0]);node.setAttribute('y1',values[1])
    node.setAttribute('x2',values[2]);node.setAttribute('y2',values[3])
   }
  }
  let size=0
  while(size<shapes.length&&shapes[size].attrs['data-shade']!==undefined)size++
  if(size<count){
   for(const node of nodes.splice(size,count-size)){node.remove();spare.push(node)}
  }else if(size>count){
   const fragment=document.createDocumentFragment(),added=[]
   for(let i=count;i<size;i++){
    const node=spare.pop()||document.createElementNS(root.namespaceURI,'path')
    fragment.appendChild(node)
    added.push(node)
   }
   group.insertBefore(fragment,nodes[count]||null)
   nodes.splice(count,0,...added)
  }
  const retained=Math.min(count,size)
  count=size
  for(let i=0;i<size;i++){
   const node=nodes[i],a=shapes[i].attrs,b=i<retained?previous[i]?.attrs:null
   if(!b||a.d!==b.d)node.setAttribute('d',a.d)
   if(!b||a.fill!==b.fill){
    node.setAttribute('fill',a.fill)
    node.setAttribute('stroke',a.stroke)
   }
   if(!b||a['data-shade']!==b['data-shade'])node.setAttribute('data-shade',a['data-shade'])
   if(!b||a['data-object']!==b['data-object'])node.setAttribute('data-object',a['data-object'])
   if(!b||a['stroke-width']!==b['stroke-width'])node.setAttribute('stroke-width',a['stroke-width'])
   if(!b||a['fill-rule']!==b['fill-rule']){
    if(a['fill-rule'])node.setAttribute('fill-rule',a['fill-rule'])
    else node.removeAttribute('fill-rule')
   }
  }
  previous=shapes
  for(let i=size;i<shapes.length;i++){
   const {tag,attrs,text}=shapes[i]
   let node=nodes[i]
   if(node?.localName!==tag){
    const fresh=document.createElementNS(root.namespaceURI,tag)
    if(node)node.replaceWith(fresh)
    else group.appendChild(fresh)
    node=nodes[i]=fresh
   }
   for(const key of node.getAttributeNames())if(!Object.hasOwn(attrs,key))node.removeAttribute(key)
   for(const key in attrs)if(node.getAttribute(key)!==String(attrs[key]))node.setAttribute(key,attrs[key])
   if(text!==undefined&&text!==node.textContent)node.textContent=text
  }
  while(nodes.length>shapes.length)nodes.pop().remove()
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
 const local=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse())
 root.addEventListener('pointerdown',e=>{
  if(e.button!==0||drag||e.altKey)return
  const panel=e.target.getAttribute('data-handle')
  const view=data.views.find(v=>Math.abs(v.cx-local(e).x)<=data.width/data.views.length/2)
  if(panel===null&&view?.flat&&!states.length)return
  root.focus();root.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,camera,flat:view?.flat,index:index<0?data.start:index}
  if(panel!==null){
   const single={...data,views:[{...data.views[+panel],names:[data.handle]}]}
   drag.track=states.map(state=>project(single,state,camera,1,depth).find(o=>o.tag==='circle').attrs)
   root.setAttribute('data-drag','')
  }
 })
 root.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(drag.track){
   const p=local(e)
   const previous=index<0?drag.index:index
   let best=Infinity
   for(const [i,{cx,cy}] of drag.track.entries()){
    const d=(cx-p.x)**2+(cy-p.y)**2
    // A folded track can project both branches to exactly the same pixel.
    if(d<best||(d===best&&Math.abs(i-previous)<Math.abs(index-previous))){best=d;index=i}
   }
  }else if(drag.flat)index=Math.min(n,Math.max(0,drag.index+Math.round(dx*n/250)))
  else camera=[drag.camera[0]-dx/110,drag.camera[1]+dy/105]
  schedule()
 })
 function end(e){
  if(e.pointerId===drag?.id){drag=null;root.removeAttribute('data-drag')}
 }
 for(const event of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(event,end)
 root.addEventListener('keydown',e=>{
  if(e.key==='Home'){index=-1;camera=initial;drag=null;root.removeAttribute('data-drag')}
  else if(states.length&&['ArrowLeft','ArrowRight'].includes(e.key))index=Math.min(n,Math.max(0,(index<0?data.start:index)+(e.key==='ArrowRight'?1:-1)))
  else if(e.key.startsWith('Arrow'))camera=[camera[0]+({'ArrowLeft':1,'ArrowRight':-1}[e.key]||0)*Math.PI/12,camera[1]+({'ArrowUp':1,'ArrowDown':-1}[e.key]||0)*Math.PI/12]
  else return
  e.preventDefault();schedule()
 })
}
