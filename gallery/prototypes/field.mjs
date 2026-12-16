// Independent visual reference for field direction and integral curves.
import {liteAdaptor,HTMLHandler,TeX,SVG,TeXFont} from '../../vendor/mathjax.mjs'
import {writeFileSync} from 'node:fs'
const adaptor=liteAdaptor()
const doc=new HTMLHandler(adaptor).create('',{InputJax:new TeX(),OutputJax:new SVG({font:new TeXFont(),fontCache:'none'})})
function label(tex,x,y,color){
 const node=adaptor.tags(doc.convert(tex,{display:false}),'svg')[0]
 const [l,t,w,h]=adaptor.getAttribute(node,'viewBox').split(/ +/).map(Number)
 return '<g color="'+color+'" transform="translate('+x+' '+y+') scale(.029) translate('+(-l-w/2)+' '+(-t-h/2)+')">'+adaptor.innerHTML(node)+'</g>'
}
const svg=String.raw`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 530" role="img" aria-labelledby="name description" style="touch-action:none">
<title id="name">Campo vectorial y curva integral</title>
<desc id="description">Campo de silla F(x,y) = (x,−y). Arrastra P o pulsa en el plano. La trayectoria sigue el campo. El origen es un equilibrio. Las flechas del fondo indican dirección y la flecha destacada utiliza una escala fija.</desc>
<defs>
<linearGradient id="horizontal"><stop stop-color="white" stop-opacity="0"/><stop offset=".08" stop-color="white"/><stop offset=".92" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
<linearGradient id="vertical" x2="0" y2="1"><stop stop-color="white" stop-opacity="0"/><stop offset=".1" stop-color="white"/><stop offset=".9" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
<mask id="mx"><rect width="760" height="530" fill="url(#horizontal)"/></mask>
<mask id="my"><rect width="760" height="530" fill="url(#vertical)"/></mask>
<radialGradient id="clear"><stop offset=".58" stop-color="black"/><stop offset="1" stop-color="white"/></radialGradient>
<mask id="spacing"><rect width="760" height="530" fill="white"/><ellipse id="vspace" rx="57" ry="31" fill="url(#clear)"/><circle id="pspace" r="26" fill="url(#clear)"/></mask>
</defs>
<rect width="760" height="530" fill="transparent"/>
<g fill="none" stroke="#90a5b4" stroke-width="1.25" opacity=".58">
<path d="M37 265H715l-7 -4m7 4l-7 4M380 499V30l-4 7m4 -7l4 7"/>
</g>
${label('x',729,265,'#d7e3ea')}${label('y',382,14,'#d7e3ea')}
<g mask="url(#mx)"><g mask="url(#my)">
<path mask="url(#spacing)" id="field" stroke="#8ba8bb" stroke-opacity=".62" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
<g transform="translate(380 265)">
<path id="curve" fill="none" stroke="#62dcc2" stroke-width="3.1"/>
<g fill="#a3f7de">${'<circle r="3.5"/>'.repeat(23)}</g>
</g></g></g>
<circle cx="380" cy="265" r="3.1" fill="#b5c5ce"/>
<g id="v">
<path id="arrow" stroke="#ffb965" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<g id="fieldLabel">${label(String.raw`\vec F(P)`,0,0,'#ffbf74')}</g>
</g>
<g id="handle" style="cursor:grab" tabindex="0" role="button" aria-label="Mover P con las flechas. Inicio para restaurar.">
<circle r="22" fill="transparent"/>
<circle id="halo" r="11" fill="none" stroke="#effaff" stroke-width="1.6" opacity="0"/>
<circle r="6" fill="#f3f8fa" stroke="#111316" stroke-width="1.7"/>
<g pointer-events="none">${label('P',17,-21,'#f3f8fa')}</g>
</g>
<script><![CDATA[
(()=>{
 const root=document.currentScript.ownerSVGElement
 const el=id=>root.getElementById(id)
 const attr=(id,k,v)=>el(id).setAttribute(k,v)
 const place=(id,x,y)=>attr(id,'transform','translate('+x+' '+y+')')
 const {abs,exp,hypot,log,max,min,sign}=Math
 const dots=[...root.querySelectorAll('g[fill="#a3f7de"] circle')]
 const home=[103,-86]
 let [a,b]=home,active,phase=0,from,to
 function arrow(x,y,u,v){
  const length=hypot(u,v)
  if(!length)return ''
  const k=min(.32,10/length)
  return 'M'+[x,y]+'l'+[u,v]+'m'+[(-u-.51*v)*k,(-v+.51*u)*k]+'l'+[(u+.51*v)*k,(v-.51*u)*k]+'l'+[(-u+.51*v)*k,(-v-.51*u)*k]
 }
 function orbit(s){
  const t=from+(to-from)*s
  return [a*exp(t),b*exp(-t)]
 }
 function flow(){
  dots.forEach((dot,i)=>{
   const t=(i-11+phase)*1.08,x=a*exp(t),y=b*exp(-t)
   dot.setAttribute('cx',x);dot.setAttribute('cy',y)
   dot.setAttribute('opacity',min(1,max(0,(hypot(x,y)-5)/20),max(0,(hypot(x-a,y-b)-8)/15)))
  })
 }
 function draw(){
  const X=380+a,Y=265+b,u=.59*a,v=-.59*b,len=hypot(u,v)
  place('handle',X,Y)
  attr('arrow','d',arrow(X,Y,u,v))
  attr('arrow','stroke-width',min(3.6,.09*len))
  place('fieldLabel',X+u*.53-17,Y+v*.53+22)
  attr('vspace','cx',X+u*.53-17);attr('vspace','cy',Y+v*.53+22)
  attr('vspace','opacity',min(1,max(0,(len-9)/20)))
  attr('pspace','cx',X+17);attr('pspace','cy',Y-21)
  attr('fieldLabel','opacity',min(1,max(0,(len-9)/20)))
  // The axis orbits are open half-rays. The origin is stationary.
  from=b?log(abs(b)/265):-log(380/max(.001,abs(a)))-8
  to=a?log(380/abs(a)):log(265/max(.001,abs(b)))+8
  const path=[]
  if(a||b)for(let i=0;i<=200;i++)path.push(orbit(i/200))
  attr('curve','d',path.length?'M'+path.join('L'):'')
  flow()
 }
 function field(){
  let background=''
  for(let i=-7;i<=7;i++)for(let j=-5;j<=5;j++){
   const x=i*46,y=j*44,r=hypot(x,y)
   if(!r)continue
   const k=min(23,r*.35)/r
   background+=arrow(380+x-x*k/2,265+y+y*k/2,x*k,-y*k)
  }
  attr('field','d',background)
 }
 function set(x,y){
  a=abs(x)<3?0:max(-190,min(190,x))
  b=abs(y)<3?0:max(-169,min(169,y))
  draw()
 }
 function point(e){return new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse())}
 root.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  const p=point(e),hit=el('handle').contains(e.target)
  active={id:e.pointerId,x:hit?p.x-a:380,y:hit?p.y-b:265}
  root.setPointerCapture(e.pointerId)
  set(p.x-active.x,p.y-active.y)
 }
 root.onpointermove=e=>{if(active?.id===e.pointerId){const p=point(e);set(p.x-active.x,p.y-active.y)}}
 root.onlostpointercapture=()=>active=null
 el('handle').onpointerenter=el('handle').onfocus=()=>attr('halo','opacity',.48)
 el('handle').onpointerleave=el('handle').onblur=()=>attr('halo','opacity',0)
 el('handle').onkeydown=e=>{
  const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(e.key==='Home')set(...home)
  if(delta){e.preventDefault();set(a+delta[0]*8,b+delta[1]*8)}
 }
 field()
 draw()
 function frame(time){
  phase=time/4400%1
  flow()
  if(root.isConnected)requestAnimationFrame(frame)
 }
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(frame)
})()
]]></script></svg>`
writeFileSync(new URL('03-field.svg',import.meta.url),svg)
writeFileSync(new URL('03-field.html',import.meta.url),`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Campo vectorial</title>
<style>body{margin:0}section{position:relative;max-width:760px;aspect-ratio:760/530;margin:auto;border-radius:var(--radius,10px);overflow:hidden;background:#101113}
iframe,pre{color-scheme:light;box-sizing:border-box;position:absolute;inset:0;width:100%;height:100%;margin:0;border:0;background:#101113}
pre{overflow:auto;color:#bed3dd;padding:36px 16px 16px;font:12px/1.6 monospace}
button{position:absolute;right:6px;top:6px;padding:7px;cursor:pointer;background:#101113;color:#9eb3bf;border:0;opacity:0}
section:hover button,button:focus-visible,button[aria-pressed=true]{opacity:1}@media(hover:none){button{opacity:1}}</style>
<section><iframe title="Campo vectorial" sandbox="allow-scripts" src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}"></iframe><pre hidden>${svg.replaceAll('&','&amp;').replaceAll('<','&lt;')}</pre><button aria-label="Ver código SVG" aria-pressed="false">&lt;/&gt;</button></section>
<script>const [frame,pre,b]=document.querySelector('section').children;b.onclick=()=>{frame.hidden=!frame.hidden;pre.hidden=!frame.hidden;b.setAttribute('aria-pressed',String(frame.hidden))}</script></html>`)
