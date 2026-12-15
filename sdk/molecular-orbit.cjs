// Orthographic molecular projection. Coordinates come from the author.
function project(points,yaw,pitch){
 const c=Math.cos(yaw),s=Math.sin(yaw),u=Math.cos(pitch),v=Math.sin(pitch)
 return points.map(([x,y,z])=>{
  const w=x*s+z*c
  return [500+x*c-z*s,120-y*u+w*v,y*v+w*u]
 })
}
function orbit(points,project){
 const root=document.currentScript.ownerSVGElement
 const panel=root.querySelector('[data-view="spatial"]')
 const atoms=[...panel.querySelectorAll('[data-atom]')].sort((a,b)=>a.dataset.atom-b.dataset.atom)
 const edges=[...panel.querySelectorAll('[data-edge]')]
 let yaw=0,pitch=0,drag,frame
 function draw(){
  frame=0
  const projected=project(points,yaw,pitch)
  const layers=atoms.map((node,i)=>{
   const [x,y,z]=projected[i]
   node.setAttribute('transform','translate('+x+' '+y+')')
   return {node,z}
  })
  for(const node of edges){
   const [a,b]=node.dataset.edge.split(',')
   const [x,y,z]=projected[a],[X,Y,Z]=projected[b]
   for(const [k,n] of Object.entries({x1:x,y1:y,x2:X,y2:Y}))node.firstChild.setAttribute(k,n)
   layers.push({node,z:Math.min(z,Z)-.01})
  }
  for(const layer of layers.sort((a,b)=>a.z-b.z))panel.appendChild(layer.node)
 }
 function update(){if(!frame)frame=requestAnimationFrame(draw)}
 panel.addEventListener('pointerdown',e=>{
  if(e.button||e.shiftKey||e.altKey||!e.isPrimary)return
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw,pitch}
 })
 root.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.moved&&Math.hypot(dx,dy)<3)return
  if(!drag.moved)root.setPointerCapture(e.pointerId)
  drag.moved=true
  yaw=drag.yaw-dx*.018
  pitch=drag.pitch+dy*.018
  update()
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(type,e=>{if(e.pointerId===drag?.id)drag=null})
 root.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return
  const step=Math.PI/(e.shiftKey?90:12)
  yaw+=step*((e.key==='ArrowLeft')-(e.key==='ArrowRight'))
  pitch+=step*((e.key==='ArrowDown')-(e.key==='ArrowUp'))
  e.preventDefault()
  update()
 })
 root.addEventListener('keydown',e=>{if(e.key==='Home'){yaw=pitch=0;update()}})
}
module.exports=function spatial(sites,bonds,ink,bg,red,blue,legacy){
 const program=legacy?String(orbit).replace(/ root.addEventListener\('keydown',e=>\{\n[\s\S]*?\n \}\)\n/,''):orbit
 const raw=sites.map(p=>[p.x,p.y,p.z||0])
 const center=[0,1,2].map(i=>{const values=raw.map(p=>p[i]);return (Math.max(...values)+Math.min(...values))/2})
 const shifted=raw.map(p=>p.map((x,i)=>x-center[i]))
 const scale=76/Math.max(...shifted.map(p=>Math.hypot(...p)))
 const points=shifted.map(p=>p.map(x=>x*scale))
 const view=project(points,0,0)
 const layers=sites.map((p,i)=>{
  const [x,y,z]=view[i]
  const color=p.symbol==='O'?red:p.symbol==='N'?blue:ink
  return {z,svg:'<g data-atom="'+i+'" data-key="atom:'+p.id+'" transform="translate('+x+' '+y+')"><circle r="12" fill="'+bg+'" stroke="'+color+'" stroke-width="2"/><text text-anchor="middle" dominant-baseline="central" fill="'+color+'" font-family="Georgia,serif" font-size="13">'+p.symbol+'</text></g>'}
 })
 for(const b of bonds){
  const a=sites.findIndex(p=>p.id===b.a),j=sites.findIndex(p=>p.id===b.b)
  const [x,y,z]=view[a],[X,Y,Z]=view[j]
  layers.push({z:Math.min(z,Z)-.01,svg:'<g data-edge="'+a+','+j+'" data-key="bond:'+b.id+'"><line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+ink+'" stroke-width="4"/></g>'})
 }
 return {svg:'<g data-view="spatial" style="cursor:grab"><rect x="400" width="200" height="240" fill="transparent"/>'+layers.sort((a,b)=>a.z-b.z).map(l=>l.svg).join('')+'</g>',script:';('+program+')('+JSON.stringify(points)+','+project+')'}
}
