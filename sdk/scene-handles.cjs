'use strict'
// Scalar handles can measure screen distance or a signed rotation. Pointer
// samples update the state immediately. Painting waits for the next frame.
module.exports=function handles(spec,create,ops){
 const root=document.currentScript.ownerSVGElement
 const vm=create(spec.code,spec.controls,ops)
 const nodes=root.querySelectorAll('[data-bind]')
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
  const c=spec.controls[i]
  vm.regs[-1-i]=Math.max(c.lo,Math.min(c.hi,value))
  dirty=true;schedule()
 }
 function position(e){
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(grab.inverse)
  if(grab.axis!=='angle')return p[grab.axis]
  const x=p.x-grab.ox,y=p.y-grab.oy
  return Math.hypot(x,y)<1?null:Math.atan2(y,x)
 }
 root.addEventListener('pointerdown',e=>{
  const hit=e.target.closest('[data-control]')
  if(!hit||!e.isPrimary||e.button!==0||e.shiftKey)return
  const i=+hit.getAttribute('data-control')
  grab={id:e.pointerId,i,axis:hit.getAttribute('data-axis'),gain:+hit.getAttribute('data-gain')||1,
   ox:+hit.getAttribute('data-ox'),oy:+hit.getAttribute('data-oy'),inverse:root.getScreenCTM().inverse()}
  grab.prev=position(e)
  root.setPointerCapture(e.pointerId)
 })
 root.addEventListener('pointermove',e=>{
  if(grab?.id!==e.pointerId)return
  const p=position(e),{i,prev,axis,gain}=grab
  grab.prev=p
  if(prev===null||p===null)return
  let d=p-prev
  if(axis==='angle')d=Math.atan2(Math.sin(d),Math.cos(d))
  change(i,vm.regs[-1-i]+gain*d)
 })
 root.addEventListener('lostpointercapture',e=>{if(e.pointerId===grab?.id)grab=null})
 function reset(){
  grab=null;vm.reset();time=spec.poster;dirty=true;last=performance.now();schedule()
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
   change(i,vm.regs[-1-i]+sign*(hi-lo)/(e.shiftKey?200:40))
  }else return
  e.preventDefault()
 })
 if(!paused&&clock.length)schedule()
}
