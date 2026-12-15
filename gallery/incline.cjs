// Uniform block sliding without friction on a fixed plane.
// The handle chooses a new slope, with no acceleration of the support.
const {renderMath}=require('../engine/src/mathjax.js')
const glyphs=Object.entries({angle:'\\alpha',mass:'m',normal:'\\vec N',weight:'m\\vec g'}).map(([id,tex])=>{
  const m=renderMath(tex)
  return `<g id="${id}" transform="translate(${-9.5*m.width} ${9.5*(m.height-m.depth)}) scale(.019)">${m.svg.slice(m.svg.indexOf('>')+1,-6)}</g>`
}).join('')
function pose(degrees){
  const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
  const n=degrees===90?0:88*c,h=Math.min(8,n/4)
  return {
    plane:{transform:`rotate(${-degrees})`,'aria-valuenow':degrees},
    base:{transform:`translate(${-144*c} ${144*s})`},
    arc:{d:degrees?`M46 0A46 46 0 0 0 ${46*c} ${-46*s}`:''},
    alpha:{x:68*Math.cos(a/2),y:-68*Math.sin(a/2),opacity:Math.min(1,degrees/16)},
    reaction:{d:n?`M0 0V${-n}M${-.42*h} ${h-n}L0 ${-n}L${.42*h} ${h-n}`:'','stroke-width':Math.min(2.6,n/6)},
    N:{x:-n*s-19*c,y:-n*c+19*s,opacity:Math.min(1,n/16)},
    m:{x:20*c-29*s,y:-20*s-29*c},
    gravity:{transform:`translate(${-22*s} ${-22*c})`}
  }
}
function bind(svg,pose){
  const plane=svg.querySelector('#plane')
  function set(angle){
    for(const [id,attrs] of Object.entries(pose(Math.max(0,Math.min(90,angle))))){
      const node=svg.querySelector('#'+id)
      for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value)
    }
  }
  plane.onpointerdown=e=>{plane.setPointerCapture(e.pointerId);e.preventDefault()}
  plane.onpointermove=e=>{
    if(!plane.hasPointerCapture(e.pointerId))return
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    if(p.x>0||p.y<0)set(Math.atan2(Math.max(0,-p.y),Math.max(0,p.x))*180/Math.PI)
  }
  plane.onkeydown=e=>{
    const a=Number(plane.getAttribute('aria-valuenow'))
    const next={Home:0,End:90,ArrowLeft:a+1,ArrowRight:a-1,ArrowUp:a+1,ArrowDown:a-1}[e.key]
    if(next!==undefined){e.preventDefault();set(next)}
  }
}
function draw(glyphs,pose,bind){
const state=pose(30)
const attrs=id=>'id="'+id+'" '+Object.entries(state[id]).map(([k,v])=>k+'="'+v+'"').join(' ')
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-200 -168 400 336" fill="none" stroke-linecap="round" stroke-linejoin="round" style="background:#101010">
<title>Block on a frictionless incline</title>
<desc>Drag the upper end to change the slope. The normal force at the contact midpoint and weight at the center of mass share a scale.</desc>
<defs>${glyphs}</defs>
<style>#plane{cursor:grab;touch-action:none;outline:none}#plane:hover .cue,#plane:focus-visible .cue{stroke:#89bce6;stroke-opacity:.55}</style>
<g ${attrs('base')}>
<path d="M0 0H107" stroke="#85929b" stroke-dasharray="3 4"/>
<path ${attrs('arc')} stroke="#74c8b0" stroke-width="1.5"/>
<use ${attrs('alpha')} href="#angle" color="#74c8b0"/>
</g>
<g ${attrs('plane')} role="slider" aria-label="Inclination in degrees" aria-valuemin="0" aria-valuemax="90" tabindex="0">
<g pointer-events="none">
<path d="${Array.from({length:35},(_,i)=>'M'+(-136+8*i)+' 0l-6 7').join('')}" stroke="#87939a"/>
<path d="M-144 0H144" stroke="#e3e9e7" stroke-width="2"/>
<rect x="-32" y="-44" width="64" height="44" stroke="#e3e9e7" fill="#192024" stroke-width="1.6" rx="1"/>
<path ${attrs('reaction')} stroke="#8ec4f0"/>
<circle r="2.6" fill="#8ec4f0"/>
</g>
<path d="M45 0H144" stroke="transparent" stroke-width="26"/>
<circle cx="144" r="4" fill="#e3e9e7"/>
<circle class="cue" cx="144" r="14" fill="transparent"/>
</g>
<use ${attrs('N')} href="#normal" color="#8ec4f0"/>
<use ${attrs('m')} href="#mass" color="#e3e9e7"/>
<g ${attrs('gravity')}>
<path d="M0 0V88M-3.36 80L0 88L3.36 80" stroke="#f3eee1" stroke-width="2.6"/>
<circle r="2.6" fill="#f3eee1"/>
<use href="#weight" x="24" y="78" color="#f3eee1"/>
</g>
<script><![CDATA[(${bind})(document.currentScript.ownerSVGElement,${pose})]]></script></svg>`
}
const svg=draw(glyphs,pose,bind)
const source=`${pose}\n${bind}\n${draw}\nconst glyphs=${JSON.stringify(glyphs)}\nprocess.stdout.write(draw(glyphs,pose,bind))`
module.exports=[{title:'Frictionless incline',source,svg}]
if(require.main===module){
const fs=require('node:fs')
fs.writeFileSync('output/gallery/Incline.svg',svg)
fs.writeFileSync('output/gallery/Incline.html','<!doctype html><style>body{margin:0;background:#101010}svg{display:block;width:100%;max-width:570px;margin:auto}</style>\n'+svg)
}
