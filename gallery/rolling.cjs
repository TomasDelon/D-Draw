// Constant-speed rolling to the right. Camera translation is excluded from velocities.
const {renderMath}=require('../engine/src/mathjax.js')
const glyphs=Object.entries({center:'C',point:'P',contact:'I',vc:'\\vec v_C',vp:'\\vec v_P'}).map(([id,tex])=>{
  const m=renderMath(tex)
  return `<g id="${id}" transform="translate(${-9.5*m.width} ${9.5*(m.height-m.depth)}) scale(.019)">${m.svg.slice(m.svg.indexOf('>')+1,-6)}</g>`
}).join('')
function arrow(x,y){
  const l=Math.hypot(x,y)
  if(l<1e-8)return {d:''}
  const k=Math.min(8/l,.3)
  return {d:`M0 0L${x} ${y}M${x-k*(x+.43*y)} ${y-k*(y-.43*x)}L${x} ${y}L${x-k*(x-.43*y)} ${y-k*(y+.43*x)}`,'stroke-width':Math.min(2.6,l/6)}
}
function pose(a,arrow){
  const s=Math.sin(a),c=Math.cos(a),x=-83*s,y=83*c,u=49*(1-c),v=-49*s
  const visibility=Math.min(1,Math.hypot(u,v)/20)
  return {
    ground:{transform:`translate(${110-41*a} 174)`},
    wheel:{transform:`translate(${110+42*a} 174)`,'aria-valuenow':a*180/Math.PI},
    spoke:{x2:x,y2:y},
    rim:{transform:`translate(${x} ${y})`},
    speed:arrow(u,v),
    speedLabel:{x:u+11,y:v-17,opacity:visibility},
    name:{x:-18*s,y:18*c,opacity:visibility}
  }
}
function bind(svg,pose,arrow){
  const wheel=svg.querySelector('#wheel')
  const angle=()=>Number(wheel.getAttribute('aria-valuenow'))*Math.PI/180
  function set(a){
    for(const [id,attrs] of Object.entries(pose(Math.max(0,Math.min(2*Math.PI,a)),arrow))){
      const node=svg.querySelector('#'+id)
      for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v)
    }
  }
  const local=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x
  let offset
  wheel.onpointerdown=e=>{
    offset=local(e)-42*angle()
    wheel.setPointerCapture(e.pointerId)
    e.preventDefault()
  }
  wheel.onpointermove=e=>{if(wheel.hasPointerCapture(e.pointerId))set((local(e)-offset)/42)}
  wheel.onkeydown=e=>{
    const a=angle(),step=(e.shiftKey?1:5)*Math.PI/180
    const next={Home:0,End:2*Math.PI,ArrowRight:a+step,ArrowLeft:a-step}[e.key]
    if(next!==undefined){e.preventDefault();set(next)}
  }
}
function draw(glyphs,pose,bind,arrow){
const state=pose(2.05,arrow)
const attrs=id=>'id="'+id+'" '+Object.entries(state[id]).map(([k,v])=>k+'="'+v+'"').join(' ')
const path=Array.from({length:361},(_,i)=>{
 const t=i*Math.PI/180
 return (i?'L':'M')+(83*(t-Math.sin(t))).toFixed(3)+' '+(83*Math.cos(t)).toFixed(3)
}).join('')
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 22 510 290" fill="none" stroke-linecap="round" stroke-linejoin="round" style="background:#101010">
<title>Rolling without slipping</title>
<desc>Drag the wheel horizontally through a revolution. The camera follows part of the motion. Both velocities are measured relative to the ground.</desc>
<defs>${glyphs}<clipPath id="window"><rect x="14" y="24" width="482" height="280"/></clipPath></defs>
<style>#wheel{cursor:grab;touch-action:none;outline:none}#wheel:hover .cue,#wheel:focus-visible .cue{stroke:#89bce6;stroke-opacity:.55}</style>
<g clip-path="url(#window)">
<g ${attrs('ground')}>
<path d="${Array.from({length:98},(_,i)=>'M'+(8*i-112)+' 83l-6 7').join('')}" stroke="#87939a"/>
<path d="${path}" stroke="#74c8b0" stroke-width="1.5" stroke-dasharray="4 5" opacity=".8"/>
</g></g>
<path d="M14 257H496" stroke="#e3e9e7" stroke-width="1.7"/>
<g ${attrs('wheel')} role="slider" aria-label="Wheel rotation in degrees" aria-valuemin="0" aria-valuemax="360" tabindex="0">
<circle r="83" stroke="#e3e9e7" stroke-width="2" fill="#89bce6" fill-opacity=".045"/>
<g pointer-events="none">
<path d="M0 0V83" stroke="#86929b" stroke-dasharray="3 4"/>
<line ${attrs('spoke')} stroke="#adbac0" stroke-width="1.5"/>
<circle cy="83" r="3" fill="#e3e9e7"/>
<use href="#contact" y="106" color="#e3e9e7"/>
<path d="${arrow(49,0).d}" stroke="#8ec4f0" stroke-width="2.6"/>
<circle class="cue" r="12"/>
<circle r="3.6" fill="#8ec4f0"/>
<use href="#center" x="-14" y="12" color="#e3e9e7"/>
<use href="#vc" x="42" y="-17" color="#8ec4f0"/>
<g ${attrs('rim')}>
<path ${attrs('speed')} stroke="#ecb678"/>
<circle r="4.3" fill="#ecb678"/>
<use ${attrs('name')} href="#point" color="#ecb678"/>
<use ${attrs('speedLabel')} href="#vp" color="#ecb678"/>
</g></g></g>
<script><![CDATA[(${bind})(document.currentScript.ownerSVGElement,${pose},${arrow})]]></script></svg>`
}
const svg=draw(glyphs,pose,bind,arrow)
const source=`${arrow}\n${pose}\n${bind}\n${draw}\nconst glyphs=${JSON.stringify(glyphs)}\nprocess.stdout.write(draw(glyphs,pose,bind,arrow))`
module.exports=[{title:'Rolling without slipping',source,svg}]
if(require.main===module){
const fs=require('node:fs')
fs.writeFileSync('output/gallery/Rolling.svg',svg)
fs.writeFileSync('output/gallery/Rolling.html','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#101010}svg{display:block;width:100%;max-width:670px;margin:auto}</style>\n'+svg)
}
