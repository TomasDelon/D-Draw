// Pick a point locally in the projected graph. Reject singular inverse steps
// rather than swapping sheets at a fold of the projection.
module.exports=function controls(orbit,project,data,initial,tools,dependent,local){
 const root=document.currentScript.ownerSVGElement
 const group=root.querySelector('[data-field]')
 const points=data.layers.filter(o=>o.graph)
 const original=points.map(o=>o.dots[0])
 const functions=points.map(o=>tools().expr(o.graph.expression,['x','y']))
 let camera=initial,drag,frame
 const render=(d,c)=>{camera=c;return project(d,c)}
 orbit(render,data,initial)
 function update(i,p){
  const o=points[i],G={...o.graph,f:functions[i]}
  const changes=[]
  for(const layer of data.layers)if(layer.anchor===o.name){
   try{const geometry=local(G,p,layer.relation||(layer.arrow?'gradient':'tangentPlane'),dependent);if(geometry.dots)geometry.dots=geometry.points;changes.push([layer,geometry])}
   catch{return false}
  }
  for(const [layer,geometry] of changes)Object.assign(layer,geometry)
  o.dots=[p]
  return true
 }
 const draw=()=>{if(!frame)frame=requestAnimationFrame(()=>{
  frame=0
  group.innerHTML=render(data,camera)
 })}
 root.addEventListener('keydown',e=>{
  if(e.key==='Home'){points.forEach((o,i)=>update(i,original[i]));drag=null;root.removeAttribute('data-moving');draw()}
 },true)
 root.addEventListener('pointerdown',e=>{
  const i=points.findIndex(o=>o.name===e.target.getAttribute('data-point'))
  if(i<0||drag||e.button!==0)return
  e.stopImmediatePropagation();root.focus();root.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,i}
  root.setAttribute('data-moving',points[i].name)
 },true)
 root.addEventListener('pointermove',e=>{
  if(drag?.id!==e.pointerId)return
  const i=drag.i,o=points[i],{lo,hi}=o.graph,f=functions[i]
  const target=new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse())
  const {azimuth:a,elevation:b}=camera,c=Math.cos(a),s=Math.sin(a),C=Math.cos(b),S=Math.sin(b)
  const {scale,center:[X,Y,Z]}=data
  const u=(target.x-320)/scale,v=(target.y-190)/scale
  const base=X*c+Y*s
  let [x,y]=o.dots[0],r=c*x+s*y-base
  const at=t=>[X+c*t-s*u,Y+s*t+c*u]
  const residual=t=>S*t-C*(f(...at(t))-Z)-v
  const h=(hi-lo)*1e-5
  for(let k=0;k<10;k++){
   const error=residual(r)
   if(Math.abs(error)<1e-7)break
   const slope=(residual(r+h)-residual(r-h))/(2*h)
   if(Math.abs(slope)<1e-5)return
   r-=error/slope
  }
  const [m,n]=at(r),z=f(m,n)
  if(!Number.isFinite(z)||Math.abs(residual(r))>1e-5||Math.min(m,n)<lo||Math.max(m,n)>hi||Math.hypot(m-x,n-y)>(hi-lo)*.25)return
  if(update(i,[m,n,z]))draw()
 },true)
 root.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId){drag=null;root.removeAttribute('data-moving')}})
}
