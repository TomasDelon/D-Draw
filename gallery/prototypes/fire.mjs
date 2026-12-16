// One editable SVG study. MathJax only supplies the three chemical labels.
import {liteAdaptor,HTMLHandler,TeX,SVG,TeXFont} from '../../vendor/mathjax.mjs'
import {writeFileSync} from 'node:fs'
const adaptor=liteAdaptor()
const doc=new HTMLHandler(adaptor).create('',{InputJax:new TeX(),OutputJax:new SVG({font:new TeXFont(),fontCache:'none'})})
function label(tex,x,y,color){
 const node=adaptor.tags(doc.convert(tex,{display:false}),'svg')[0]
 const [l,t,w,h]=adaptor.getAttribute(node,'viewBox').split(/ +/).map(Number)
 return '<g color="'+color+'" transform="translate('+x+' '+y+') scale(.022) translate('+(-l-w/2)+' '+(-t-h/2)+')">'+adaptor.innerHTML(node)+'</g>'
}
const svg=String.raw`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 470" role="img" aria-labelledby="name desc">
<title id="name">Combustión de una vela</title>
<desc id="desc">Entra oxígeno por los lados. El dióxido de carbono y el vapor de agua ascienden con los gases calientes. Arrastra la llama hacia los lados para inclinarla.</desc>
<defs>
 <radialGradient id="halo"><stop stop-color="#ffab31" stop-opacity=".24"/><stop offset=".48" stop-color="#ff8922" stop-opacity=".075"/><stop offset="1" stop-color="#ff8425" stop-opacity="0"/></radialGradient>
 <linearGradient id="edge" x2="0" y2="1">
  <stop stop-color="#ff8c35"/><stop offset=".43" stop-color="#ffb448"/><stop offset=".76" stop-color="#ffcf63"/><stop offset=".93" stop-color="#84bfff"/><stop offset="1" stop-color="#5673d9" stop-opacity=".35"/>
 </linearGradient>
 <radialGradient id="heart" cx=".49" cy=".87" r=".82">
  <stop stop-color="#352639"/><stop offset=".16" stop-color="#91502b"/><stop offset=".34" stop-color="#ffbb42"/><stop offset=".68" stop-color="#fff5bb"/><stop offset="1" stop-color="#fff2a1"/>
 </radialGradient>
 <linearGradient id="wax"><stop stop-color="#716a61"/><stop offset=".1" stop-color="#bdb09b"/><stop offset=".36" stop-color="#efe0c5"/><stop offset=".78" stop-color="#c1b59e"/><stop offset="1" stop-color="#7e7261"/></linearGradient>
 <linearGradient id="fade" x2="0" y2="1"><stop stop-color="white"/><stop offset=".52" stop-color="white"/><stop offset="1"/></linearGradient>
 <mask id="cut"><rect x="235" y="316" width="170" height="138" fill="url(#fade)"/></mask>
 <radialGradient id="pool"><stop stop-color="#ffb255"/><stop offset=".66" stop-color="#ffda91"/><stop offset="1" stop-color="#fff1d2"/></radialGradient>
 <marker id="in" orient="auto" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="11" refX="10" refY="5.5"><path d="M1 1L10 5.5 1 10" fill="none" stroke="#83c7f5" stroke-width="1.85" stroke-linejoin="round"/></marker>
 <marker id="out" orient="auto" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="11" refX="10" refY="5.5"><path d="M1 1L10 5.5 1 10" fill="none" stroke="#f8b864" stroke-width="1.85" stroke-linejoin="round"/></marker>
</defs>
<ellipse cx="320" cy="230" rx="183" ry="207" fill="url(#halo)"/>
<g mask="url(#cut)">
 <path d="M258 337H382V460H258Z" fill="url(#wax)"/>
 <path d="M258 337 Q260 350 274 350 C282 352 274 381 284 381 C294 380 283 355 302 353 C326 356 341 350 358 352 Q379 352 382 337" fill="#ffebc1" opacity=".62"/>
 <ellipse cx="320" cy="337" rx="62" ry="15" fill="url(#pool)"/>
 <ellipse cx="320" cy="337" rx="41" ry="8" fill="#f3a448" opacity=".35"/>
 <path d="M288 338 Q305 345 334 342" stroke="#fff3cd" stroke-width="1.5" fill="none"/>
</g>
<g id="air" fill="none" stroke-width="1.75" stroke-linecap="round">
 <g id="intake" stroke="#83c7f5" marker-end="url(#in)">
  <path d="M102 283C171 283 208 282 251 247"/>
  <path d="M538 283C469 283 432 282 389 247"/>
 </g>
 <g id="plume" stroke="#f8b864" marker-end="url(#out)">
  <path d="M256 193C248 141 279 119 271 53"/>
  <path d="M384 193C392 141 361 119 369 53"/>
 </g>
</g>
${label('\\mathrm{O}_2',141,259,'#83c7f5')}
${label('\\mathrm{O}_2',499,259,'#83c7f5')}
<g id="products">
${label('\\mathrm{CO}_2',230,72,'#f8bd73')}
${label('\\mathrm{H}_2\\mathrm{O}',415,72,'#f8bd73')}
</g>
<g id="fire" style="cursor:ew-resize;touch-action:none">
 <path id="shell" fill="url(#edge)" d="M320 319C240 313 297 220 324 110C317 189 406 302 320 319Z"/>
 <path id="core" fill="url(#heart)" d="M320 311C260 303 311 211 321 145C324 215 389 299 320 311Z"/>
 <path id="base" d="M320 316C292 313 296 289 316 266C324 278 350 307 320 316" fill="#493644" opacity=".54"/>
 <path d="M320 337Q320 310 312 295" fill="none" stroke="#372938" stroke-width="5.5" stroke-linecap="round"/>
 <path d="M315 302L312 295" stroke="#ff8344" stroke-width="4" stroke-linecap="round"/>
 <path id="hit" d="M320 308L320 125" stroke="transparent" stroke-width="94" fill="none" stroke-linecap="round"/>
</g>
<script><![CDATA[
(function(){
 const get=id=>document.getElementById(id)
 let tilt=0,grab
 const fire=get('fire'),svg=fire.ownerSVGElement
 const x=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x
 fire.onpointerdown=e=>{grab={x:x(e),angle:tilt};fire.setPointerCapture(e.pointerId)}
 fire.onpointermove=e=>{if(grab){tilt=Math.max(-72,Math.min(72,grab.angle+x(e)-grab.x));paint(last)}}
 fire.onlostpointercapture=()=>{grab=null}
 fire.ondblclick=()=>{tilt=0;paint(last)}
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches
 let last=0
 function paint(t){
  last=t
  const sway=4*Math.sin(t*2.7)+2*Math.sin(t*5.2)
  const tip=320+tilt+sway,top=111+4*Math.sin(t*3.1)+Math.abs(tilt)*.22
  const mid=320+tilt*.35+1.6*Math.sin(t*2)
  get('shell').setAttribute('d','M320 319C'+(mid-81)+' 312 '+(tip-20)+' 200 '+tip+' '+top+'C'+(tip+4)+' 188 '+(mid+88)+' 298 320 319Z')
  get('core').setAttribute('d','M320 311C'+(mid-60)+' 302 '+(tip-13)+' 217 '+(tip-.14*tilt)+' '+(top+31)+'C'+(tip+3)+' 213 '+(mid+64)+' 295 320 311Z')
  get('hit').setAttribute('d','M320 308L'+tip+' '+top)
  get('products').setAttribute('transform','translate('+tilt*1.12+' 0)')
  for(const [i,p] of [...get('intake').children].entries()){
   const d=i?1:-1
   p.setAttribute('d','M'+(320+218*d)+' 283C'+(320+149*d)+' 283 '+(320+112*d+.21*tilt)+' 282 '+(320+69*d+.37*tilt)+' 247')
  }
  for(const [i,p] of [...get('plume').children].entries()){
   const d=i?1:-1
   p.setAttribute('d','M'+(320+64*d+.49*tilt)+' 193C'+(320+72*d+.75*tilt)+' 141 '+(320+41*d+tilt)+' 119 '+(320+49*d+1.12*tilt)+' 53')
  }
 }
 function frame(ms){paint(ms/1000);requestAnimationFrame(frame)}
 if(!still)requestAnimationFrame(frame)
 else paint(0)
})()
]]></script>
</svg>`
writeFileSync(new URL('01-fire.svg',import.meta.url),svg)
writeFileSync(new URL('01-fire.html',import.meta.url),'<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Combustión</title><style>body{margin:0}figure{margin:0;padding:16px;background:#101113;border-radius:var(--radius,12px)}svg{display:block;width:100%;max-width:740px;margin:auto}</style><figure>'+svg+'</figure></html>')
