'use strict'
// Finite Cartesian controls use compiled states only. No source interpreter in the SVG.
function live(rows,axes,markup,shapesById){
 const root=document.currentScript.ownerSVGElement,group=root.querySelector('[data-stage]')
 const origin=axes.map(a=>a.start-a.lo)
 let values=origin.slice(),drag,frame
 const index=v=>v.reduceRight((n,x,i)=>n*axes[i].count+x,0)
 const shapes=v=>rows[index(v)].map(id=>shapesById[id])
 function draw(){
  frame=0
  const next=shapes(values),nodes=group.children
  if(next.length!==nodes.length||next.some((s,i)=>s.tag!==nodes[i].localName)){
   group.innerHTML=markup(next)
  }else next.forEach(({attrs,text},i)=>{
   const node=nodes[i]
   for(const k of node.getAttributeNames())if(!(k in attrs))node.removeAttribute(k)
   for(const [k,v] of Object.entries(attrs))if(node.getAttribute(k)!==String(v))node.setAttribute(k,v)
   if(text!==undefined&&text!==node.textContent)node.textContent=text
  })
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(draw)}
 root.addEventListener('pointerdown',e=>{
  if(drag||e.button!==0||e.altKey||!e.target.hasAttribute('data-control'))return
  const i=+e.target.getAttribute('data-control')
  root.focus();root.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,i}
  root.setAttribute('data-drag',i)
 })
 root.addEventListener('pointermove',e=>{
  if(e.pointerId!==drag?.id)return
  const {i}=drag,p=new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse())
  let best=Infinity,chosen=values[i]
  const probe=values.slice()
  for(let k=0;k<axes[i].count;k++){
   probe[i]=k
   const {cx,cy}=shapes(probe).at(i-axes.length).attrs
   const d=(cx-p.x)**2+(cy-p.y)**2
   if(d<best||d===best&&Math.abs(k-values[i])<Math.abs(chosen-values[i])){best=d;chosen=k}
  }
  if(chosen!==values[i]){values[i]=chosen;schedule()}
 })
 for(const key of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(key,e=>{
  if(drag?.id===e.pointerId){drag=null;root.removeAttribute('data-drag')}
 })
 root.addEventListener('keydown',e=>{
  if(e.key==='Home')values=origin.slice()
  else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
   const i=e.shiftKey&&axes.length===3?2:+['ArrowUp','ArrowDown'].includes(e.key)
   const delta=['ArrowRight','ArrowUp'].includes(e.key)?1:-1
   values[i]=Math.max(0,Math.min(axes[i].count-1,values[i]+delta))
  }else return
  e.preventDefault();schedule()
 })
}
exports.script=function(grid,rows,markup){
 const ids=new Map(),table=[]
 const compact=rows.map(row=>row.map(shape=>{
  const key=JSON.stringify(shape)
  if(!ids.has(key)){ids.set(key,table.length);table.push(shape)}
  return ids.get(key)
 }))
 const json=v=>JSON.stringify(v).replaceAll('<','\\u003c')
 const active=grid.axes.map((_,i)=>'svg[data-drag="'+i+'"] [data-control="'+i+'"]').join(',')
 return '<style>'+active+',svg:hover:not([data-drag]) [data-handle]{fill-opacity:.16}</style><script><![CDATA[;('+live+')('+json(compact)+','+json(grid.axes)+','+markup+','+json(table)+')]]></script>'
}
