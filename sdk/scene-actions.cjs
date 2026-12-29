'use strict'
// Installed only in scenes with interaction signals or actions. The scalar player owns the clock,
// pointer capture, clamping, keyboard reset and frame scheduler.
module.exports=function actions(root,vm,spec,change,reset,clock){
 const history=[],controls=spec.controls
 const targets=new Map()
 const nodes=root.querySelectorAll('[data-bind]')
 for(const [index,key,v] of spec.bindings)if(key==='data-next')targets.set(nodes[index],v)
 function valid(i,next){
  const prev=vm.regs[-1-i]
  vm.regs[-1-i]=next
  try{vm.run(clock());return true}
  catch{vm.regs[-1-i]=prev;vm.run(clock());return false}
 }
 function undo(){
  const last=history.at(-1)
  if(last&&valid(...last)){history.pop();change(...last)}
 }
 function activate(hit){
  const key=hit.getAttribute('data-action')
  if(key==='undo')return undo()
  if(key==='reset'){release();history.length=0;reset();return}
  const i=Number(key),prev=vm.regs[-1-i]
  // A second click can arrive before the first frame paints.
  const ref=targets.get(hit)
  if(ref)vm.run(clock())
  const next=ref?vm.read(ref):Number(hit.getAttribute('data-next'))
  if(!Number.isSafeInteger(next)||next<controls[i].lo||next>controls[i].hi||next===prev)return
  // Check dependent expressions before committing a discrete transition.
  if(!valid(i,next))return
  if(history.length===64)history.shift()
  history.push([i,prev])
  change(i,next)
 }
 // Transient flags never enter undo history or become editable inputs.
 for(const node of root.querySelectorAll('[data-hover]')){
  const index=Number(node.getAttribute('data-hover'))
  node.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')change(index,1)})
  node.addEventListener('pointerleave',()=>change(index,0))
  node.addEventListener('focusin',()=>change(index,1))
  node.addEventListener('focusout',()=>change(index,0))
 }
 let tracking
 root.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button||e.shiftKey)return
  const group=e.target.closest('[data-held]')
  if(group&&e.target.closest('[data-control]'))tracking={id:e.pointerId,index:Number(group.getAttribute('data-held')),x:e.clientX,y:e.clientY}
 },true)
 root.addEventListener('pointermove',e=>{
  if(tracking?.id!==e.pointerId||tracking.active||e.clientX===tracking.x&&e.clientY===tracking.y)return
  tracking.active=true
  change(tracking.index,1)
 },true)
 function release(e){
  if(e&&e.pointerId!==tracking?.id)return
  if(tracking?.active)change(tracking.index,0)
  tracking=null
 }
 for(const event of ['pointercancel','lostpointercapture','pointerup'])root.addEventListener(event,release,true)
 root.addEventListener('click',e=>{
  const hit=e.target.closest('[data-action]')
  if(hit&&!e.shiftKey&&!e.button)activate(hit)
 })
 root.addEventListener('dblclick',e=>{
  if(e.target.closest('[data-control]'))history.length=0
 })
 root.addEventListener('keydown',e=>{
  if(e.key==='Home'){release();history.length=0;return}
  const hit=e.target.closest('[data-action]')
  if(hit&&(e.key==='Enter'||e.key===' ')){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat)activate(hit)
  }else if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&history.length){
   e.preventDefault();undo()
  }
 },true)
}
