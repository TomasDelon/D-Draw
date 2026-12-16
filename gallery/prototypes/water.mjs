// Four independent water prototypes. No compiler or gallery runtime.
import {liteAdaptor,HTMLHandler,TeX,SVG,TeXFont} from '../../vendor/mathjax.mjs'
import {writeFileSync} from 'node:fs'
const adaptor=liteAdaptor()
const doc=new HTMLHandler(adaptor).create('',{InputJax:new TeX(),OutputJax:new SVG({font:new TeXFont(),fontCache:'none'})})
function label(tex,x,y,color){
 const node=adaptor.tags(doc.convert(tex,{display:false}),'svg')[0]
 const [l,t,w,h]=adaptor.getAttribute(node,'viewBox').split(/ +/).map(Number)
 return '<g color="'+color+'" transform="translate('+x+' '+y+') scale(.029) translate('+(-l-w/2)+' '+(-t-h/2)+')">'+adaptor.innerHTML(node)+'</g>'
}
const defs=`<defs>
<linearGradient id="water" x2="0" y2="1"><stop stop-color="#75dfef" stop-opacity=".73"/><stop offset=".09" stop-color="#3bbbe9" stop-opacity=".62"/><stop offset=".6" stop-color="#187fc3" stop-opacity=".5"/><stop offset="1" stop-color="#164983" stop-opacity=".44"/></linearGradient>
<linearGradient id="metal"><stop stop-color="#586877"/><stop offset=".18" stop-color="#a1b5c3"/><stop offset=".35" stop-color="#e4eef0"/><stop offset=".64" stop-color="#8295a5"/><stop offset="1" stop-color="#435564"/></linearGradient>
<linearGradient id="steel" x2="0" y2="1"><stop stop-color="#d2e0e6"/><stop offset=".23" stop-color="#a2b3bf"/><stop offset=".76" stop-color="#4f616f"/><stop offset="1" stop-color="#899eac"/></linearGradient>
<radialGradient id="bead" cx=".35" cy=".29" r=".72"><stop stop-color="#adf5ff"/><stop offset=".29" stop-color="#4fb7e7"/><stop offset=".75" stop-color="#15659c"/><stop offset="1" stop-color="#81d4ea"/></radialGradient>
<linearGradient id="veil"><stop stop-color="white" stop-opacity="0"/><stop offset=".16" stop-color="white"/><stop offset=".84" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient>
<mask id="fade"><rect width="640" height="440" fill="url(#veil)"/></mask>
<marker id="tip" markerWidth="12" markerHeight="12" refX="10" refY="6" orient="auto" markerUnits="userSpaceOnUse"><path d="M1 1L10 6 1 11" fill="none" stroke="#ffbf70" stroke-width="2.4" stroke-linejoin="round"/></marker>
</defs>`
const gold='#ffbf70',ink='#d9e7ed'
const cards=[]
function study(id,title,description,body,draw,period,poster,drag){
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 440" role="img" aria-labelledby="name desc">
<title id="name">${title}</title><desc id="desc">${description}</desc>
${defs}
${body}
<script><![CDATA[
(()=>{
const root=document.currentScript.ownerSVGElement
const get=id=>root.getElementById(id)
const attr=(id,k,v)=>get(id).setAttribute(k,v)
const move=(id,x,y=0)=>attr(id,'transform','translate('+x+' '+y+')')
const d=(id,path)=>attr(id,'d',path)
const {PI,sin,cos,exp,min,max,sqrt,acos}=Math,turn=2*PI
const clamp=x=>max(0,min(1,x))
const draw=${draw}
let phase=${poster},last=performance.now(),grab
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
function frame(now){
 if(!grab){phase=(phase+max(0,now-last)/${period*1000})%1;draw(phase)}
 last=now
 if(root.isConnected)requestAnimationFrame(frame)
}
${drag?`for(const hit of root.querySelectorAll('#grab,#lift,#load')){
hit.style.touchAction='none'
const local=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse())
hit.onpointerdown=e=>{if(!e.isPrimary||e.button!==0)return;grab={p:local(e),phase};hit.setPointerCapture(e.pointerId)}
hit.onpointermove=e=>{if(!grab||!e.isPrimary)return
 const p=local(e)
 ${drag}
 draw(phase)}
hit.onlostpointercapture=()=>grab=null}`:''}
draw(phase)
if(!reduced)requestAnimationFrame(frame)
})()
]]></script></svg>`
 writeFileSync(new URL('02-'+id+'.svg',import.meta.url),svg)
 cards.push(`<section><iframe sandbox="allow-scripts" title="${title}" src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}"></iframe><pre hidden>${svg.replaceAll('&','&amp;').replaceAll('<','&lt;')}</pre><button aria-label="Ver código SVG" aria-pressed="false">&lt;/&gt;</button></section>`)
}
study('tank','Agua en movimiento','El carro acelera de un lado al otro. La superficie se inclina y oscila. Arrastra el recipiente horizontalmente.',`
<path d="M0 364H640" stroke="#a2b6bf" stroke-width="2" mask="url(#fade)"/>
<g id="grab" style="cursor:ew-resize">
<path d="M142 111V313H498V111" fill="#87cfee" fill-opacity=".034" stroke="#acc2cc" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
<path id="waterline" fill="url(#water)"/>
<path id="surface" fill="none" stroke="#a3effc" stroke-width="3"/>
<rect x="121" y="317" width="398" height="12" rx="4" fill="url(#steel)"/>
${[196,444].map((x,i)=>`<g transform="translate(${x} 346)"><circle r="17" stroke="#94a7b2" stroke-width="2" fill="#22303a"/><path id="wheel${i}" d="M-13 0H13M0 -13V13" stroke="#849ba8" stroke-width="2.8"/><circle r="5" fill="#d2dfe3"/></g>`).join('')}
<g id="acc"><path id="arrow" fill="none" stroke="${gold}" stroke-width="3" marker-end="url(#tip)"/>${label(String.raw`\vec a`,320,48,gold)}</g>
<rect x="138" y="108" width="364" height="220" fill="transparent"/>
</g>`,function(q){
 const u=turn*q,x=88*cos(u),a=-cos(u)
 move('grab',x)
 for(let i=0;i<2;i++)attr('wheel'+i,'transform','rotate('+(x*180/(18*PI))+')')
 d('arrow','M'+(320-57*a)+' 79h'+(114*a))
 attr('acc','opacity',clamp((Math.abs(a)-.11)*6))
 let path=''
 for(let i=0;i<=100;i++){
  const r=i/100-.5
  const y=211-44*cos(u-.25)*sin(PI*r)+5*sin(2*u-.8)*cos(turn*r)-3*cos(3*u)*sin(3*PI*r)
  path+=(i?'L':'M')+(320+350*r)+' '+y
 }
 d('waterline',path+'L495 310H145Z');d('surface',path)
},4.6,.41,`const x=cos(grab.phase*turn)+(p.x-grab.p.x)/88
 const f=acos(max(-1,min(1,x)))/turn
 phase=grab.phase>.5?1-f:f`)
study('drop','Goteo','La gota crece bajo la boquilla, se separa y cae. Al impactar se propagan ondas por la superficie.',`
<g mask="url(#fade)">
<path id="pool" fill="url(#water)"/>
<path id="wave" stroke="#92e7f8" stroke-width="2.6" fill="none"/>
<g id="ripples" fill="none" stroke="#a4ebff" stroke-width="1.6"><ellipse id="r1" cx="320" cy="324"/><ellipse id="r2" cx="320" cy="324"/></g>
</g>
<defs><clipPath id="air"><path id="airline"/></clipPath></defs>
<path id="lip" fill="url(#bead)" stroke="#97dff8" stroke-width="1.2"/>
<g clip-path="url(#air)">
<path id="drop" fill="url(#bead)" stroke="#97dff8" stroke-width="1.3" stroke-linejoin="round"/>
<path id="shine" fill="none" stroke="#e7fcff" stroke-width="2.6" stroke-linecap="round"/>
</g>
<path d="M277 30H363V66Q363 74 355 78L337 92V112H303V92L285 78Q277 74 277 66Z" fill="url(#metal)" stroke="#c6d6de" stroke-width="1.4"/>
<rect x="270" y="26" width="100" height="14" rx="4" fill="url(#steel)"/>
<rect x="297" y="102" width="46" height="12" rx="3" fill="url(#steel)"/>
<path d="M304 114H336" stroke="#a1e9fa" stroke-width="2.4"/>`,function(q){
 const attached=q<.54,v=clamp(q/.54),t=max(0,(q-.54)/.25)
 const k=clamp((v-.62)/.38),pinch=k*k*(3-2*k)
 // Both contours meet at the same pinch point at release.
 const gap=16*(1-pinch),base=114+14*pinch
 const tail=clamp(t*4),relax=tail*tail*(3-2*tail)
 const r=16+4*sin(PI*v*.75)+1.2*relax
 const bottom=125+55*v+144*t*t
 const cy=bottom-r*(.68+.32*v)
 const tip=base+144*t*t+6*relax
 const h=cy-tip
 const side=sign=>[320+sign*r,cy]
 const rootX=gap*v+relax*2
 const bulb='C'+[320-gap-rootX*.14,tip+h*.35,320-r,cy-h*.44,...side(-1)]+
  'C'+[320-r,cy+(bottom-cy)*.57,320-r*.56,bottom,320,bottom]+
  'S'+[320+r,cy+(bottom-cy)*.57,...side(1)]+
  'C'+[320+r,cy-h*.44,320+gap+rootX*.14,tip+h*.35,320+gap,tip]
 const start=attached?'M304 114Q'+[320-gap,114+pinch*4,320-gap,base]:'M320 '+tip
 d('drop',start+bulb+(attached?'Q'+[320+gap,114+pinch*4,336,114]:'')+'Z')
 const recoil=exp(-t*8)*cos(14*t)*clamp(1-t/1.84)
 const rim=1-exp(-t*8)*clamp(1-t/1.84),height=125+3*recoil
 const y1=118+2.27*rim
 d('lip','M304 114C'+[320-16*rim,y1,320-8.96*rim,height,320,height]+
   'S'+[320+16*rim,y1,336,114]+'Z')
 attr('lip','opacity',attached?0:1)
 d('shine','M'+[320-r*.73,cy+1]+'Q'+[320-r*.73,cy-4,320-r*.46,cy-10])
 attr('shine','opacity',.92*clamp((v-.15)*3))
 const age=(q+.21)%1
 let path=''
 for(let i=0;i<=160;i++){
  const x=i*4,s=Math.abs(x-320)
  const wave=exp(-(((s-360*age)/39)**2))*cos((s-360*age)*.105)*11
  const splash=18*exp(-((s/18)**2))*cos(age*43)*exp(-age*9)
  path+=(i?'L':'M')+x+' '+(324+(wave+splash)*exp(-3.5*age)*clamp(age*34)*clamp((1-age)*8))
 }
 d('wave',path);d('pool',path+'V408H0Z');d('airline',path+'V0H0Z')
 for(let j=0;j<2;j++){
  const r=max(0,360*age-j*41)
  attr('r'+(j+1),'cy',324+r*.08)
  attr('r'+(j+1),'rx',r);attr('r'+(j+1),'ry',r*.12)
 }
 attr('ripples','opacity',.72*exp(-3*age)*clamp((age-.12)*8)*clamp((1-age)*8))
},2.8,.657)
study('press','Prensa hidráulica','Arrastra cualquiera de los dos pistones. Los émbolos desplazan el mismo volumen de agua. La sección de la derecha es cuatro veces mayor.',`
<defs><clipPath id="bore"><path d="M92 80H196V299H335V80H543V364H92Z"/></clipPath></defs>
<g clip-path="url(#bore)">
<path id="liquid" fill="url(#water)"/>
<path id="current" stroke="#97e2fa" stroke-width="2.5" opacity=".8" fill="none" stroke-linecap="round"/>
</g>
<path d="M88 86V368H547V86M200 86V295H331V86" fill="none" stroke="#94a7b3" stroke-width="8" stroke-linejoin="round"/>
${[104,208].map((w,i)=>`<g id="${i?'lift':'grab'}" style="cursor:ns-resize">
<rect x="-15" y="-75" width="30" height="70" fill="url(#metal)"/>
<rect x="${-w*.37}" y="-82" width="${w*.74}" height="12" rx="3" fill="url(#steel)" stroke="#d7e3e5"/>
<rect x="${-w/2}" y="-21" width="${w}" height="21" rx="2" fill="url(#steel)" stroke="#baced5"/>
<path d="M${-w/2} -7h${w}" stroke="#21333d" stroke-width="4"/>
${label('S_'+(i+1),0,29,ink)}
</g>`).join('')}
<g id="load" style="cursor:ns-resize"><rect x="-56" y="-135" width="112" height="53" rx="4" fill="#40372e" stroke="${gold}" stroke-width="2"/>${label('m',0,-109,gold)}</g>
<g id="push"><path d="M0 -139V-83" fill="none" stroke="${gold}" stroke-width="3" marker-end="url(#tip)"/>${label(String.raw`\vec F`,28,-116,gold)}</g>`,function(q){
 const p=(1-cos(turn*q))*.5
 const a=159+107*p,b=211-107*p/4
 attr('push','opacity',clamp(5*sin(turn*q)));move('grab',144,a);move('push',144,a);move('lift',439,b);move('load',439,b)
 d('liquid','M92 '+a+'H196V299H335V'+b+'H543V364H92Z')
 const v=sin(turn*q)
 let path=''
 for(let i=0;i<3;i++){
  const x=246+35*i,y=332
  path+='M'+(x-7*v)+' '+(y-8)+'l'+(9*v)+' 8l'+(-9*v)+' 8'
 }
 d('current',path);attr('current','opacity',Math.abs(v))
},5,.31,`const x=cos(grab.phase*turn)-2*(p.y-grab.p.y)*(hit.id==='grab'?1:-4)/107
 const f=acos(max(-1,min(1,x)))/turn
 phase=grab.phase>.5?1-f:f`)
study('flow','Flujo en una contracción','En un conducto plano, el caudal se conserva. Los trazadores se aceleran al atravesar la garganta.',`
<g mask="url(#fade)">
<path id="pipe" fill="url(#water)"/>
<path id="walls" stroke="#bacfd9" stroke-width="6" fill="none"/>
<g id="lines" fill="none" stroke="#a7eaff" stroke-width="1.4" opacity=".42"></g>
<g id="dots" fill="#b9f4ff"></g>
</g>
<g stroke="${gold}" fill="none" stroke-width="3" marker-end="url(#tip)"><path d="M96 233H138"/><path d="M285 233H390"/></g>
${label(String.raw`\vec v_1`,116,206,gold)}
${label(String.raw`\vec v_2`,337,206,gold)}
<g fill="none" stroke="#99b7c5" stroke-dasharray="4 6" stroke-width="1.6"><path d="M96 100V340M285 172V268"/></g>`,function(q){
 if(!get('dots').children.length){
  const area=[0],h=x=>120-72*(.5-.5*cos(PI*clamp((x-140)/140)))+72*(.5-.5*cos(PI*clamp((x-380)/180)))
  const curve=(r,back=false)=>Array.from({length:321},(_,i)=>{const x=back?640-2*i:2*i;return x+' '+(220+r*h(x))}).join('L')
  d('walls','M'+curve(-1)+'M'+curve(1))
  d('pipe','M'+curve(-1)+'L'+curve(1,true)+'Z')
  for(let x=1;x<=640;x++)area.push(area[x-1]+h(x-.5))
  const add=(parent,tag)=>{const el=document.createElementNS(root.namespaceURI,tag);get(parent).append(el);return el}
  const particles=[]
  for(const [i,r] of [-.85,-.54,.54,.85].entries()){
   add('lines','path').setAttribute('d','M'+curve(r))
   for(let j=0;j<9;j++){
    const dot=add('dots','circle')
    dot.setAttribute('r',j===3?4.7:3)
    particles.push({dot,r,offset:(j+(i*.39)%1)/9})
   }
  }
  get('dots').paint=q=>{
   for(const {dot,r,offset} of particles){
    const target=((offset+q)%1)*area[640]
    let lo=0,hi=640
    while(hi-lo>1){let m=(hi+lo)>>1;if(area[m]<=target)lo=m;else hi=m}
    const x=lo+(target-area[lo])/(area[hi]-area[lo])
    dot.setAttribute('cx',x);dot.setAttribute('cy',220+r*h(x))
   }
  }
 }
 get('dots').paint(q)
},6,0)
writeFileSync(new URL('02-water.html',import.meta.url),`<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Agua</title><style>
body{margin:0}main{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;max-width:1280px;margin:auto}
section{position:relative;background:#101113;border-radius:var(--radius,10px);aspect-ratio:640/440;overflow:hidden}
iframe{color-scheme:light;background:#101113}iframe,pre{position:absolute;inset:0;border:0;width:100%;height:100%;box-sizing:border-box;margin:0}
pre{overflow:auto;padding:32px 16px 16px;color:#d0e3ed;font:12px/1.6 monospace}
button{position:absolute;top:3px;right:5px;color:#adbec7;background:#101113;border:0;border-radius:5px;cursor:pointer;padding:7px;opacity:0}
section:hover button,button:focus-visible,button[aria-pressed=true]{opacity:1}
@media(hover:none){button{opacity:1}}@media(max-width:600px){main{grid-template-columns:minmax(0,1fr)}}
</style><main>${cards.join('')}</main><script>
for(const b of document.querySelectorAll('button'))b.onclick=()=>{
 const [frame,pre]=b.parentElement.children
 frame.hidden=!frame.hidden
 pre.hidden=!frame.hidden
 b.setAttribute('aria-pressed',String(frame.hidden))
}
</script></html>`)
