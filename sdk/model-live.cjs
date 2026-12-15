module.exports=function live(data,start,states,initial,project,markup,depth){
 const root=document.currentScript.ownerSVGElement,group=root.querySelector('[data-stage]')
 let camera=initial,index=-1,drag,frame
 states=states.map(changes=>({...start,...changes}))
 const n=states.length-1
 function paint(){
  frame=0
  const state=index<0?start:states[index]
  const shapes=project(data,state,camera,index<0?data.initialPhase:index/n,depth)
  const nodes=group.children
  // Keep the existing paths, including their pointer targets, between frames.
  if(nodes.length!==shapes.length||shapes.some((s,i)=>s.tag!==nodes[i].localName)){
   group.innerHTML=markup(shapes)
   return
  }
  for(const [i,{attrs,text}] of shapes.entries()){
   const node=nodes[i]
   for(const key of node.getAttributeNames())if(!Object.hasOwn(attrs,key))node.removeAttribute(key)
   for(const [key,value] of Object.entries(attrs))if(node.getAttribute(key)!==String(value))node.setAttribute(key,value)
   if(text!==undefined&&text!==node.textContent)node.textContent=text
  }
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
