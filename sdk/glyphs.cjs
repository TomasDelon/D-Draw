// Standalone browser probe. No code or raster data enters the exported SVG.
async function auditGlyphs(root=document.querySelector('svg')){
 if(!root)throw TypeError('Expected a mounted SVG')
 await document.fonts.ready
 const ns='http://www.w3.org/2000/svg'
 const boxes=[],collisions=[],origin=root.getBoundingClientRect()
 const canvas=document.createElementNS('http://www.w3.org/1999/xhtml','canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true})
 const styles=['font-family','font-size','font-weight','font-style','font-stretch','text-anchor',
  'dominant-baseline','alignment-baseline','baseline-shift','letter-spacing','word-spacing','white-space','direction']
 // Copy only text and positioned spans. Preserve computed typography without copying page resources.
 function copy(node){
  if(node.nodeType===3)return document.createTextNode(node.data)
  if(!['text','tspan'].includes(node.localName))return document.createTextNode('')
  const clean=document.createElementNS(ns,node.localName),style=getComputedStyle(node)
  for(const name of ['x','y','dx','dy','rotate','textLength','lengthAdjust']){
   if(node.hasAttribute(name))clean.setAttribute(name,node.getAttribute(name))
  }
  for(const key of styles)clean.style.setProperty(key,style.getPropertyValue(key))
  for(const child of node.childNodes)clean.append(copy(child))
  return clean
 }
 const labels=root.querySelectorAll('text')
 let truncated=labels.length>256,budget=16000000
 for(let i=0;i<Math.min(256,labels.length);i++){
  const el=labels[i],r=el.getBoundingClientRect(),m=el.getScreenCTM()
  if(!m||!r.width||!r.height||getComputedStyle(el).visibility!=='visible')continue
  let hidden=false
  for(let p=el;p&&p!==root;p=p.parentElement)if(+getComputedStyle(p).opacity===0)hidden=true
  if(hidden)continue
  const w=Math.ceil(r.width+8)*2,h=Math.ceil(r.height+8)*2
  if(w>8192||h>8192||w*h>budget){truncated=true;continue}
  budget-=w*h
  const layer=document.createElementNS(ns,'svg'),text=copy(el)
  layer.setAttribute('width',w);layer.setAttribute('height',h)
  const left=r.left-4,top=r.top-4
  layer.setAttribute('viewBox',[0,0,w/2,h/2].join(' '))
  text.setAttribute('transform','matrix('+[m.a,m.b,m.c,m.d,m.e-left,m.f-top].join(' ')+')')
  layer.append(text)
  const image=new Image()
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(layer))
  await image.decode()
  canvas.width=w;canvas.height=h
  ctx.drawImage(image,0,0)
  const pixels=ctx.getImageData(0,0,w,h).data
  let x0=w,x1=-1,y0=h,y1=-1
  for(let j=3;j<pixels.length;j+=4)if(pixels[j]>=32){
   const pixel=j>>2,x=pixel%w,y=Math.floor(pixel/w)
   x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1)
  }
  if(x1<0)continue
  const box={id:el.id||'text-'+i,note:el.closest('[data-math-note]')?.getAttribute('data-math-note'),
   text:el.textContent,left:left-origin.left+x0/2,right:left-origin.left+(x1+1)/2,
   top:top-origin.top+y0/2,bottom:top-origin.top+(y1+1)/2}
  for(const prev of boxes){
   const dx=Math.min(prev.right,box.right)-Math.max(prev.left,box.left)
   const dy=Math.min(prev.bottom,box.bottom)-Math.max(prev.top,box.top)
   if(dx>0&&dy>0)collisions.push({ids:[prev.id,box.id],dx,dy})
  }
  boxes.push(box)
 }
 return {boxes,collisions,truncated}
}
module.exports={auditGlyphs}
