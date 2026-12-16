// Reuse the frozen candle artwork, replacing the convection study with a salt test.
import {readFileSync,writeFileSync} from 'node:fs'
import {liteAdaptor,HTMLHandler,TeX,SVG,TeXFont} from '../../vendor/mathjax.mjs'
const file=name=>new URL(name,import.meta.url)
const original=readFileSync(file('01-fire.svg'),'utf8')
const adaptor=liteAdaptor()
const doc=new HTMLHandler(adaptor).create('',{InputJax:new TeX(),OutputJax:new SVG({font:new TeXFont(),fontCache:'none'})})
function label(tex){
 const node=adaptor.tags(doc.convert(tex,{display:false}),'svg')[0]
 const [l,t,w,h]=adaptor.getAttribute(node,'viewBox').split(/ +/).map(Number)
 return '<g transform="translate(462 138) scale(.024) translate('+(-l-w/2)+' '+(-t-h/2)+')">'+adaptor.innerHTML(node)+'</g>'
}
const samples=[
 ['CuCl_2','#35d8ac','#86ffde','#1aaed6','#dafff6'],
 ['LiCl','#ef244b','#ff6b76','#f7305b','#ffe1c1'],
 ['NaCl','#ffb900','#ffeb39','#ffc909','#ffffc3']
]
const defs=`<linearGradient id="steel" x2="0" y2="1">
 <stop stop-color="#f8fafc"/><stop offset=".23" stop-color="#a8bdce"/>
 <stop offset=".55" stop-color="#617387"/><stop offset="1" stop-color="#bdccdb"/>
</linearGradient>
<g id="grain"><path d="M-3 -1L0 -3 3 -2 3 2 0 3 -3 2Z" fill="#ecf1f8"/>
 <path d="M-3 -1L0 0 0 3 -3 2Z" fill="#acbecd"/><path d="M0 0L3 -2 3 2 0 3Z" fill="#8099ab"/>
</g>`
const pour=`<g id="sample">
 <g id="formulas">${samples.map(([formula],i)=>'<g opacity="'+Number(!i)+'">'+label('\\mathrm{'+formula+'}')+'</g>').join('')}</g>
 <g id="spoon" transform="translate(369 91) rotate(-8)">
  <path fill="url(#steel)" stroke="#bfd3df" stroke-width=".7" d="M66 -2 Q79 -6 99 -5 L149 -7 Q159 -7 159 -1 Q159 5 149 5 L95 2 Q80 2 66 8Z"/>
  <path fill="#435365" stroke="#adbfcc" d="M0 0Q35 -10 78 -4L86 -1Q54 16 0 0Z"/>
  <g id="pile"></g>
  <path d="M0 0 Q38 5 84 -2 Q75 12 38 14 Q11 13 0 0Z" fill="url(#steel)"/>
  <path d="M1 0Q36 5 84 -2" stroke="#e9f4ff" stroke-width="1.25" fill="none"/>
 </g>
</g>
<g id="fall"></g>`
function animate(){
 const get=id=>document.getElementById(id)
 const ns='http://www.w3.org/2000/svg'
 const clamp=x=>Math.max(0,Math.min(1,x))
 const ease=x=>{x=clamp(x);return x*x*(3-2*x)}
 const between=(a,b,t)=>ease((t-a)/(b-a))
 const grains=Array.from({length:42},(_,i)=>{
  const node=document.createElementNS(ns,'use')
  node.setAttribute('href','#grain')
  const col=i%14,row=Math.floor(i/14)
  const x=7+col*4.6+row*2,y=-2-row*4.3*Math.sin((col+1)*Math.PI/15)-1.5*Math.sin(i*12)
  const start=.94+col*.068+row*.069
  get('pile').append(node)
  return {node,x,y,start,size:.55+.36*(.5+.5*Math.cos(i*13.4)),vx:-67+16*Math.sin(i*5),vy:26+10*Math.cos(4*i)}
 })
 const rgb=hex=>hex.slice(1).match(/../g).map(s=>parseInt(s,16))
 const paint=[]
 function colors(id,targets){
  Array.from(get(id).children).forEach((stop,i)=>{
   const a=rgb(stop.getAttribute('stop-color')),b=targets.map(l=>rgb(l[i]))
   paint.push((which,f)=>stop.setAttribute('stop-color','rgb('+a.map((v,k)=>Math.round(v+(b[which][k]-v)*f*(id==='pool'?.3:1))).join(',')+')'))
  })
 }
 colors('edge',samples.map(([,a,b,c])=>[a,b,c,'#84bfff','#5673d9']))
 colors('heart',samples.map(([,a,b,c,d])=>['#352639',c,b,d,d]))
 colors('halo',samples.map(([,a,b])=>[b,a,a]))
 colors('pool',samples.map(([,a,b,,d])=>[a,b,d]))
 const fire=get('fire'),svg=fire.ownerSVGElement
 let tilt=0,grab,last=0,previous=-1
 const x=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x
 fire.onpointerdown=e=>{grab={x:x(e),angle:tilt};fire.setPointerCapture(e.pointerId)}
 fire.onpointermove=e=>{if(grab){tilt=Math.max(-28,Math.min(28,grab.angle+x(e)-grab.x));draw(last)}}
 fire.onlostpointercapture=()=>{grab=null}
 fire.ondblclick=()=>{tilt=0;draw(last)}
 const duration=5.8
 function draw(time){
  last=time
  const t=time%duration,which=Math.floor(time/duration)%samples.length
  const arrive=between(0,.64,t),leave=between(3.55,4.55,t)
  const angle=-8-25*between(.43,1.04,t)+25*between(2.07,2.77,t)
  const dx=62*(1-arrive+leave)
  get('spoon').setAttribute('transform','translate('+(365+dx)+' '+(99-dx*.29)+') rotate('+angle+')')
  get('sample').setAttribute('opacity',arrive*(1-leave))
  if(previous!==which){
   previous=which
   Array.from(get('formulas').children).forEach((g,i)=>g.setAttribute('opacity',Number(i===which)))
   get('formulas').setAttribute('color','#eef2f6')
  }
  const sway=4*Math.sin(time*2.7)+2*Math.sin(time*5.2)
  const tip=320+tilt+sway,mid=320+tilt*.35+1.6*Math.sin(time*2)
  let hits=0
  for(const [i,g] of grains.entries()){
   const dt=t-g.start,node=g.node
   const dest=get(dt<0?'pile':'fall')
   if(node.parentNode!==dest)dest.append(node)
   if(dt>.78){node.setAttribute('opacity',0);hits++;continue}
   const slide=between(-.14-g.x*.004,0,dt)
   const u=dt<0?g.x*(1-slide):365+dt*g.vx
   const v=dt<0?g.y*(1-slide):99+dt*g.vy+324*dt*dt
   const depth=(v-110)/185
   const center=tip+(320-tip)*clamp(depth)
   const penetration=(39*clamp(depth*1.52)-Math.abs(u-center))
   const hit=dt<0?0:Math.max(between(-1,11,penetration),between(275,307,v))
   hits+=hit
   node.setAttribute('opacity',1-hit)
   node.setAttribute('transform','translate('+u+' '+v+') rotate('+(i*47+Math.max(0,dt)*285)+') scale('+g.size+')')
  }
  const strength=between(0,12,hits)*(1-between(3.25,5.15,t))
  for(const set of paint)set(which,strength)
  const top=111+4*Math.sin(time*3.1)-strength*(9+3*Math.sin(time*7))+Math.abs(tilt)*.22
  get('shell').setAttribute('d','M320 319C'+(mid-81)+' 312 '+(tip-20)+' 200 '+tip+' '+top+'C'+(tip+4)+' 188 '+(mid+88)+' 298 320 319Z')
  get('core').setAttribute('d','M320 311C'+(mid-60)+' 302 '+(tip-13)+' 217 '+(tip-.14*tilt)+' '+(top+31)+'C'+(tip+3)+' 213 '+(mid+64)+' 295 320 311Z')
  get('hit').setAttribute('d','M320 308L'+tip+' '+top)
 }
 const start=performance.now()-650
 function frame(ms){draw(Math.max(0,ms-start)/1000);requestAnimationFrame(frame)}
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)draw(1.84)
 else requestAnimationFrame(frame)
}
const svg=original.replace(/<title[\s\S]*?<defs>/,`<title id="name">Sales en la llama</title>
<desc id="desc">Una espátula vierte tres muestras sucesivas. El cobre da verde azulado, el litio rojo y el sodio amarillo. Los colores son ilustrativos.</desc><defs>`)
 .replace(/<marker[\s\S]*?<\/defs>/,defs+'</defs>')
 .replace(/<g id="air"[\s\S]*?(?=<g id="fire")/,'')
 .replace(/<script>[\s\S]*$/,pour+'<script><![CDATA[\nconst samples='+JSON.stringify(samples)+';('+animate+')()\n]]></script>\n</svg>')
const html=readFileSync(file('01-fire.html'),'utf8').replace(original,svg).replace('<title>Combustión','<title>Sales en la llama')
writeFileSync(file('01b-salts.svg'),svg)
writeFileSync(file('01b-salts.html'),html)
