'use strict'
// Optional paint cache. The source group stays in the document so existing
// bindings, inspection and offline vector exports keep their original paths.
module.exports=function cache(root){
 const ns='http://www.w3.org/2000/svg',xml=new XMLSerializer()
 const entries=[...root.querySelectorAll('[data-cache]')]
 if(!entries.length||!window.ResizeObserver)return
 const defs=root.querySelector('defs')
 for(const g of entries){
  if(g.querySelector('[data-control],[data-span],[data-cache]')||g.closest('defs'))continue
  const [x,y,w,h]=g.getAttribute('data-cache').split(' ').map(Number)
  const image=document.createElementNS(ns,'image')
  for(const [k,v] of Object.entries({x,y,width:w,height:h,'pointer-events':'none',preserveAspectRatio:'none'}))image.setAttribute(k,v)
  let timer,generation=0
  function invalidate(){
   const token=++generation
   clearTimeout(timer)
   image.remove()
   if(g.style.display)g.style.removeProperty('display')
   const paint=async()=>{
    try{
     if(token!==generation||!root.isConnected)return
     const m=g.getScreenCTM()
     const scale=Math.max(Math.hypot(m.a,m.b),Math.hypot(m.c,m.d))*devicePixelRatio*1.25
     const width=Math.ceil(w*scale),height=Math.ceil(h*scale)
     if(!width||!height||width*height>4000000)return
     const data='<svg xmlns="'+ns+'" width="'+width+'" height="'+height+'" viewBox="'+[x,y,w,h].join(' ')+'" preserveAspectRatio="none">'+xml.serializeToString(defs)+xml.serializeToString(g)+'</svg>'
     const src=new Image()
     src.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(data)
     await src.decode()
     if(token!==generation)return
     const canvas=document.createElementNS('http://www.w3.org/1999/xhtml','canvas')
     canvas.width=width;canvas.height=height
     canvas.getContext('2d').drawImage(src,0,0)
     const png=canvas.toDataURL()
     image.onload=()=>{if(token===generation)g.style.display='none'}
     image.setAttribute('href',png)
     g.after(image)
    }catch{ /* Keep the native vector layer in restricted viewers. */ }
   }
   if(token===1)queueMicrotask(paint)
   else timer=setTimeout(paint,110)
  }
  const observer=new MutationObserver(records=>{
   if(records.some(r=>r.attributeName!=='style'))invalidate()
  })
  observer.observe(g,{attributes:true,subtree:true})
  // A referenced path or gradient may change without mutating its use.
  const seen=new Set()
  function watch(node){
   for(const [,id] of node.outerHTML.matchAll(/(?:url\(#|href="#)(p[0-9]+)/g)){
    const resource=defs.querySelector('#'+id)
    if(resource&&!seen.has(id)){
     seen.add(id)
     observer.observe(resource,{attributes:true,subtree:true})
     watch(resource)
    }
   }
  }
  watch(g)
  observer.observe(root,{attributes:true,attributeFilter:['viewBox']})
  let size
  function resize(){
   const box=root.getBoundingClientRect()
   const key=box.width+' '+box.height+' '+devicePixelRatio
   if(size!==key){size=key;invalidate()}
  }
  new ResizeObserver(resize).observe(root)
  resize()
 }
}
