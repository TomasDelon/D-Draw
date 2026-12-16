'use strict'
// Invert a normalized, piecewise-linear cumulative measure.
function measured(base,tables){
 return function operation(op,args){
  if(op!=='locate')return base(op,args)
  const [index,p]=args,a=tables[index]
  if(p<0||p>1)throw RangeError('locate fraction outside [0,1]')
  let l=0,h=a.length-1
  while(h-l>1){
   const m=(l+h)>>1
   if(a[m]<=p)l=m
   else h=m
  }
  return l+(p-a[l])/(a[h]-a[l])
 }
}
// Drag the clock of a periodic scene on its original half-cycle.
function cycle(spec,create,ops){
 const root=document.currentScript.ownerSVGElement
 const vm=create(spec.code,spec.controls,ops),nodes=root.querySelectorAll('[data-bind]')
 let grab,time=spec.poster,origin=performance.now()-1000*spec.start
 const draw=t=>{
  time=t
  vm.run(t)
  for(const [index,key,v] of spec.bindings){
   const el=nodes[index],s=String(vm.read(v))
   if(el.getAttribute(key)!==s)el.setAttribute(key,s)
  }
 }
 const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse())
 root.addEventListener('pointerdown',e=>{
  const hit=e.target.closest('[data-span]')
  if(!hit||!e.isPrimary||e.button!==0)return
  const axis=hit.getAttribute('data-axis')
  grab={id:e.pointerId,x:point(e)[axis],axis,span:+hit.getAttribute('data-span'),phase:time/spec.seconds}
  root.setPointerCapture(e.pointerId)
 })
 root.addEventListener('pointermove',e=>{
  if(e.pointerId!==grab?.id)return
  const a=Math.cos(2*Math.PI*grab.phase)-2*(point(e)[grab.axis]-grab.x)/grab.span
  const q=Math.acos(Math.max(-1,Math.min(1,a)))/(2*Math.PI)
  draw(spec.seconds*(grab.phase>.5?1-q:q))
 })
 root.addEventListener('lostpointercapture',e=>{
  if(e.pointerId===grab?.id){grab=null;origin=performance.now()-time*1000}
 })
 root.addEventListener('keydown',e=>{
  if(e.key==='Home'){grab=null;draw(spec.poster);origin=performance.now()-time*1000}
 })
 function frame(now){
  if(!grab)draw(Math.max(0,now-origin)/1000%spec.seconds)
  if(root.isConnected)requestAnimationFrame(frame)
 }
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(frame)
}
module.exports={measured,cycle}
