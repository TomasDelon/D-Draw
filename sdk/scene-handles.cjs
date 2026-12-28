'use strict'
// Scalar handles can measure screen distance or a signed rotation. Pointer
// samples update the state immediately. Painting waits for the next frame.
module.exports=function handles(spec,create,ops,advance){
 const velocity=[],reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const root=document.currentScript.ownerSVGElement
 const vm=create(spec.code,spec.controls,ops)
 const nodes=root.querySelectorAll('[data-bind]')
 const orbit=spec.space?.orbit
 if(orbit)root.style.cursor='grab'
 const clock=spec.bindings.filter(([, ,v])=>vm.dynamic.has(v.r))
 const elements=root.querySelectorAll('[data-control]')
 let paused=matchMedia('(prefers-reduced-motion: reduce)').matches
 let time=paused?spec.poster:spec.start,last=performance.now(),pending,grab,dirty=true
 function schedule(){if(!pending)pending=requestAnimationFrame(frame)}
 function frame(now){
  pending=0
  if(!paused&&clock.length){
   time+=Math.max(0,now-last)/1000
   if(spec.once&&time>=spec.seconds){paused=true;time=spec.seconds}
   else time%=spec.seconds
  }
  if(advance(vm.regs,spec.controls,velocity,Math.min(.1,Math.max(0,now-last)/1000),reduce)){
   dirty=true
   if(!reduce)schedule()
  }
  last=now
  vm.run(time)
  for(const [index,key,v] of dirty?spec.bindings:clock){
   const el=nodes[index],s=String(vm.read(v))
   if(key==='opacity'&&el.localName==='use'){
    if(s==='0')el.setAttribute('display','none')
    else el.removeAttribute('display')
   }
   if(el.getAttribute(key)!==s)el.setAttribute(key,s)
  }
  if(dirty)for(const el of elements)el.setAttribute('aria-valuenow',vm.regs[-1-Number(el.getAttribute('data-control'))])
  dirty=false
  if(root.isConnected&&clock.length&&!paused)schedule()
 }
 function change(i,value){
  if(!pending)last=performance.now()
  const c=spec.controls[i]
  vm.regs[-1-i]=Math.max(c.lo,Math.min(c.hi,c.discrete?Math.round(value):value))
  dirty=true;schedule()
 }
 function position(e){
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(grab.inverse)
  if(grab.axis==='orbit')return p
  if(['along','between','steps'].includes(grab.axis)){
   const {dx,dy,ox,oy}=grab,n=dx*dx+dy*dy
   return n<1e-12?null:((p.x-ox)*dx+(p.y-oy)*dy)/n
  }
  if(grab.axis!=='angle')return p[grab.axis]
  const x=p.x-grab.ox,y=p.y-grab.oy
  return Math.hypot(x,y)<1?null:Math.atan2(y,x)
 }
 function seek(fraction){
  if(grab.axis!=='between'&&grab.axis!=='steps')return false
  const {lo,hi}=spec.controls[grab.i]
  if(fraction!==null)change(grab.i,lo+fraction*(hi-lo))
  return true
 }
 root.addEventListener('pointerdown',e=>{
  const hit=e.target.closest('[data-control]')
  if(!e.isPrimary){grab=null;return}
  if((!hit&&!orbit)||e.button!==0||e.shiftKey)return
  const get=key=>+hit.getAttribute('data-'+key)
  grab={id:e.pointerId,inverse:(hit||root).getScreenCTM().inverse(),axis:'orbit'}
  if(hit)Object.assign(grab,{i:get('control'),axis:hit.getAttribute('data-axis'),gain:get('gain')||1,
   ox:get('ox'),oy:get('oy'),dx:get('dx'),dy:get('dy')})
  grab.prev=position(e)
  seek(grab.prev)
  root.setPointerCapture(e.pointerId)
 })
 root.addEventListener('pointermove',e=>{
  if(grab?.id!==e.pointerId)return
  const p=position(e),{i,prev,axis,gain}=grab
  grab.prev=p
  if(seek(p)||prev===null||p===null)return
  if(axis==='orbit'){
   change(orbit[0],vm.regs[-1-orbit[0]]-.009*(p.x-prev.x))
   change(orbit[1],vm.regs[-1-orbit[1]]+.008*(p.y-prev.y))
   return
  }
  if(axis==='angle'){
   const d=p-prev
   change(i,vm.regs[-1-i]+gain*Math.atan2(Math.sin(d),Math.cos(d)))
  }else{
   grab.origin??=prev
   grab.value??=vm.regs[-1-i]
   change(i,grab.value+gain*(p-grab.origin))
  }
 })
 root.addEventListener('lostpointercapture',e=>{if(e.pointerId===grab?.id)grab=null})
 function reset(){
  grab=null;velocity.length=0;vm.reset();time=spec.poster;dirty=true;last=performance.now();schedule()
 }
 root.addEventListener('dblclick',e=>{if(e.target.closest('[data-control]'))reset()})
 root.addEventListener('keydown',e=>{
  const hit=e.target.closest('[data-control]')
  if(e.key==='Home')reset()
  else if(e.key===' '&&clock.length){
   if(spec.once&&time>=spec.seconds)time=0
   paused=!paused;last=performance.now();schedule()
  }else if(hit&&['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)){
   const i=+hit.getAttribute('data-control'),{lo,hi}=spec.controls[i]
   const y=hit.getAttribute('data-axis')==='y'
   const sign=e.key==='ArrowRight'||e.key===(y?'ArrowDown':'ArrowUp')?1:-1
   change(i,vm.regs[-1-i]+sign*(spec.controls[i].discrete?1:(hi-lo)/(e.shiftKey?200:40)))
  }else if(orbit&&['ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.key)){
   const i=orbit[e.key==='ArrowLeft'||e.key==='ArrowRight'?0:1]
   const sign=e.key==='ArrowLeft'||e.key==='ArrowDown'?1:-1
   change(i,vm.regs[-1-i]+sign*(e.shiftKey?.015:.08))
  }else return
  e.preventDefault()
 })
 if(!paused&&clock.length)schedule()
}
