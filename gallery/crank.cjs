// Fixed pivot, rigid links and a horizontal guide. Velocities assume uniform clockwise rotation.
const {renderMath}=require('../engine/src/mathjax.js')
const glyphs=Object.entries({o:'O',a:'A',b:'B',va:'\\vec v_A',vb:'\\vec v_B'}).map(([id,tex])=>{
  const m=renderMath(tex)
  return `<g id="${id}" transform="translate(${-9.5*m.width} ${9.5*(m.height-m.depth)}) scale(.019)">${m.svg.slice(m.svg.indexOf('>')+1,-6)}</g>`
}).join('')
function arrow(x,y){
  const l=Math.hypot(x,y)
  if(l<1e-8)return {d:''}
  const k=Math.min(8/l,.3)
  return {d:`M0 0L${x} ${y}M${x-k*(x+.43*y)} ${y-k*(y-.43*x)}L${x} ${y}L${x-k*(x-.43*y)} ${y-k*(y+.43*x)}`,'stroke-width':Math.min(2.6,l/6)}
}
function pose(angle,arrow){
  const t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t)
  const x=60*c,y=60*s,h=Math.sqrt(194**2-y*y)
  const u=-55*s,v=55*c,w=u-y*v/h
  return {
    crank:{x2:x,y2:y},
    rod:{x1:x,y1:y,x2:x+h},
    pin:{transform:`translate(${x} ${y})`,'aria-valuenow':angle},
    block:{transform:`translate(${x+h} 0)`},
    piston:{transform:`translate(${x+h} 0)`},
    pinSpeed:arrow(u,v),pistonSpeed:arrow(w,0),
    pinLabel:{x:19*c,y:19*s},
    pinSpeedLabel:{x:u+18*c,y:v+18*s},
    pistonSpeedLabel:{x:w,y:39,opacity:Math.min(1,Math.abs(w)/16)}
  }
}
function bind(svg,pose,arrow){
  const pin=svg.querySelector('#pin')
  function set(angle){
    const a=((angle%360)+360)%360
    for(const [id,attrs] of Object.entries(pose(a,arrow))){
      const node=svg.querySelector('#'+id)
      for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value)
    }
  }
  pin.onpointerdown=e=>{pin.setPointerCapture(e.pointerId);e.preventDefault()}
  pin.onpointermove=e=>{
    if(!pin.hasPointerCapture(e.pointerId))return
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    if(Math.hypot(p.x,p.y)>4)set(Math.atan2(p.y,p.x)*180/Math.PI)
  }
  pin.onkeydown=e=>{
    const a=Number(pin.getAttribute('aria-valuenow')),step=e.shiftKey?1:5
    const next={Home:0,End:180,ArrowRight:a+step,ArrowLeft:a-step}[e.key]
    if(next!==undefined){e.preventDefault();set(next)}
  }
}
function draw(glyphs,pose,bind,arrow){
const state=pose(250,arrow)
const attrs=id=>'id="'+id+'" '+Object.entries(state[id]).map(([k,v])=>k+'="'+v+'"').join(' ')
const rails=[-1,1].map(side=>`<g transform="scale(1 ${side})">
<path d="${Array.from({length:22},(_,i)=>'M'+(114+i*8)+' 18l-6 7').join('')}" stroke="#819099"/>
<path d="M106 18H284" stroke="#e3e9e7" stroke-width="1.7"/></g>`).join('')
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-128 -127 448 254" fill="none" stroke-linecap="round" stroke-linejoin="round" style="background:#101010">
<title>Slider-crank velocities</title>
<desc>Drag A around O to select the crank angle. Both velocity arrows assume constant clockwise rotation and share a scale. B slides horizontally.</desc>
<defs>${glyphs}</defs>
<style>#pin{cursor:grab;touch-action:none;outline:none}#pin:hover .cue,#pin:focus-visible .cue{stroke:#89bce6;stroke-opacity:.55}</style>
<circle r="60" stroke="#8998a5" stroke-dasharray="3 5"/>
${rails}
<path d="M-12 15L0 0L12 15ZM-16 15H16" fill="#192024" stroke="#a0afb4" stroke-width="1.3"/>
<line ${attrs('crank')} stroke="#74c8b0" stroke-width="6"/>
<rect ${attrs('block')} x="-24" y="-17" width="48" height="34" rx="2" fill="#202c31" stroke="#e3e9e7" stroke-width="1.6"/>
<line ${attrs('rod')} y2="0" stroke="#d3dddf" stroke-width="4"/>
<circle r="5" fill="#101010" stroke="#e3e9e7" stroke-width="2"/>
<use href="#o" x="-17" y="0" color="#e3e9e7"/>
<g ${attrs('piston')}>
<use href="#b" y="-40" color="#e3e9e7"/>
<path ${attrs('pistonSpeed')} stroke="#ecb678"/>
<circle r="3.6" fill="#ecb678"/>
<use ${attrs('pistonSpeedLabel')} href="#vb" color="#ecb678"/>
</g>
<g ${attrs('pin')} role="slider" aria-label="Clockwise crank angle in degrees" aria-valuemin="0" aria-valuemax="360" tabindex="0">
<circle class="cue" r="15" fill="transparent"/>
<g pointer-events="none">
<path ${attrs('pinSpeed')} stroke="#8ec4f0"/>
<circle r="5" stroke="#101010" stroke-width="1.5" fill="#8ec4f0"/>
<use ${attrs('pinLabel')} href="#a" color="#e3e9e7"/>
<use ${attrs('pinSpeedLabel')} href="#va" color="#8ec4f0"/>
</g></g>
<script><![CDATA[(${bind})(document.currentScript.ownerSVGElement,${pose},${arrow})]]></script></svg>`
}
const svg=draw(glyphs,pose,bind,arrow)
const source=`${arrow}\n${pose}\n${bind}\n${draw}\nconst glyphs=${JSON.stringify(glyphs)}\nprocess.stdout.write(draw(glyphs,pose,bind,arrow))`
module.exports=[{title:'Slider-crank velocities',source,svg}]
if(require.main===module){
const fs=require('node:fs')
fs.writeFileSync('output/gallery/Crank.svg',svg)
fs.writeFileSync('output/gallery/Crank.html','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#101010}svg{display:block;width:100%;max-width:670px;margin:auto}</style>\n'+svg)
}
