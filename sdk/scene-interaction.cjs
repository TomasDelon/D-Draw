'use strict'
// Propagate changes along register dependencies. Unchanged layers keep their DOM.
module.exports=function interact(spec,create,ops){
 const root=document.currentScript.ownerSVGElement,vm=create(spec.code,spec.controls,ops)
 const nodes=root.querySelectorAll('[data-bind]'),layers=root.querySelectorAll('[data-layer]')
 const {seconds,controls,space}=spec
 const paint=Array.from(layers,g=>Array.from(g.children)),prior=[]
 if(space.orbit)root.style.cursor='grab'
 const set=(el,key,v)=>{if(el.getAttribute(key)!==String(v))el.setAttribute(key,v)}
 let time=spec.poster,grab,paused=matchMedia('(prefers-reduced-motion: reduce)').matches
 let last=performance.now(),pending,dirty=true
 const changing=spec.bindings.filter(([, ,v])=>vm.dynamic.has(v.r))
 const ticking=vm.size>0
 function draw(camera=false){
  vm.run(time)
  for(const [i,key,v] of camera?spec.bindings:changing)set(nodes[i],key,vm.read(v))
  layers.forEach((g,i)=>{
   const gain=vm.read(space.layers[i].gain)
   if(!camera&&g.gain===gain)return
   g.gain=gain
   const rows=ops.layer(i,gain)
   for(let j=0;j<rows.length;j++){
    const el=paint[i][j],row=rows[j],old=prior[i]?.[j]
    el.setAttribute('d',row.d)
    if(row.fill!==old?.fill)el.setAttribute('fill',row.fill)
    if(row.stroke!==old?.stroke)el.setAttribute('stroke',row.stroke)
    if(row.opacity!==old?.opacity)el.setAttribute('opacity',row.opacity)
    if(row['stroke-width']!==old?.['stroke-width'])el.setAttribute('stroke-width',row['stroke-width'])
   }
   prior[i]=rows
  })
 }
 const coord=(e,inverse)=>new DOMPoint(e.clientX,e.clientY).matrixTransform(inverse)
 function move(ids,values){
  const [i]=ids,region=controls[i].region
  if(region){
   const [cx,cy,r,gap]=region,dx=values[0]-cx,dy=values[1]-cy,f=Math.max(1,Math.hypot(dx,dy)/r)
   values=[cx+dx/f,cy+dy/f]
   if(gap&&controls.some((c,k)=>k!==i&&c.region&&Math.hypot(vm.regs[-1-k]-values[0],vm.regs[-1-c.other]-values[1])<gap))return
  }
  ids.forEach((id,k)=>vm.regs[-1-id]=Math.min(controls[id].hi,Math.max(controls[id].lo,values[k])))
  dirty=true
 }
 root.addEventListener('pointerdown',e=>{
  if(e.button||!e.isPrimary||e.shiftKey)return
  const hit=e.target.closest('[data-control]')
  const ids=hit?hit.getAttribute('data-control').split(',').map(Number):space.orbit||[]
  const inverse=root.getScreenCTM().inverse()
  grab={id:e.pointerId,ids,inverse,start:coord(e,inverse),values:ids.map(i=>vm.regs[-1-i]),axis:hit?.getAttribute('data-axis')}
  root.setPointerCapture(grab.id)
 })
 root.addEventListener('pointermove',e=>{
  if(e.pointerId!==grab?.id)return
  const p=coord(e,grab.inverse),x=p.x-grab.start.x,y=p.y-grab.start.y
  if(!grab.moved&&Math.hypot(x,y)<2)return
  grab.moved=true
  const delta=grab.ids===space.orbit?[-x*.009,y*.008]:grab.axis==='y'?[y]:[x,y]
  move(grab.ids,grab.values.map((v,i)=>v+delta[i]))
  schedule()
 })
 root.addEventListener('pointerup',e=>{if(e.pointerId===grab?.id&&!grab.moved&&ticking){paused=!paused;last=performance.now();schedule()}})
 root.addEventListener('lostpointercapture',()=>grab=null)
 root.addEventListener('keydown',e=>{
  if(e.key==='Home'){vm.reset();time=spec.poster;dirty=true}
  else if(e.key===' '){paused=!paused;last=performance.now()}
  else{
   const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
   if(!delta)return
   const hit=e.target.closest('[data-control]'),ids=hit?hit.getAttribute('data-control').split(',').map(Number):space.orbit
   if(!ids)return
   move(ids,ids.map((k,i)=>vm.regs[-1-k]+delta[i]*(hit?8:i ? .1 : -.1)))
  }
  e.preventDefault();schedule()
 })
 function schedule(){if(!pending)pending=requestAnimationFrame(frame)}
 function frame(now){
  pending=0
  if(!paused&&ticking){
   time+=Math.max(0,now-last)/1000
   if(spec.once&&time>=seconds){paused=true;time=seconds}else time%=seconds
  }
  last=now
  draw(dirty);dirty=false
  if(root.isConnected&&ticking&&!paused)schedule()
 }
 if(!paused&&ticking){time=spec.start;schedule()}
}
