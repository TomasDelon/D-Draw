// Uniform gravity without drag. t is elapsed time divided by total flight time.
const {renderMath}=require('../engine/src/mathjax.js')
const glyphs=Object.entries({velocity:'\\vec v',gravity:'\\vec g'}).map(([id,tex])=>{
  const m=renderMath(tex)
  return `<g id="${id}" transform="translate(${-9.5*m.width} ${9.5*(m.height-m.depth)}) scale(.019)">${m.svg.slice(m.svg.indexOf('>')+1,-6)}</g>`
}).join('')
function pose(t){
  const x=36+284*t,y=218-472*t*(1-t)
  const u=50,v=50*472*(2*t-1)/284,length=Math.hypot(u,v)
  const dx=u/length,dy=v/length
  return {
    ball:{transform:`translate(${x} ${y})`,'aria-valuenow':t},
    tangent:{d:`M0 0L${u} ${v}M${u-8*dx+3.4*dy} ${v-8*dy-3.4*dx}L${u} ${v}L${u-8*dx-3.4*dy} ${v-8*dy+3.4*dx}`},
    v:{x:u+16*dy,y:v-16*dx}
  }
}
function bind(svg,pose){
  const ball=svg.querySelector('#ball')
  const time=()=>Number(ball.getAttribute('aria-valuenow'))
  function set(t){
    for(const [id,attrs] of Object.entries(pose(Math.max(0,Math.min(1,t))))){
      const node=svg.querySelector('#'+id)
      for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v)
    }
  }
  const local=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x
  let offset
  ball.onpointerdown=e=>{
    offset=local(e)-284*time()
    ball.setPointerCapture(e.pointerId)
    e.preventDefault()
  }
  ball.onpointermove=e=>{if(ball.hasPointerCapture(e.pointerId))set((local(e)-offset)/284)}
  ball.onkeydown=e=>{
    const next={Home:0,End:1,ArrowRight:time()+.01,ArrowLeft:time()-.01}[e.key]
    if(next!==undefined){e.preventDefault();set(next)}
  }
}
function draw(glyphs,pose,bind){
const state=pose(.24)
const attrs=id=>'id="'+id+'" '+Object.entries(state[id]).map(([k,v])=>k+'="'+v+'"').join(' ')
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 22 414 300" fill="none" stroke-linecap="round" stroke-linejoin="round" style="background:#101010">
<title>Velocity in free flight</title>
<desc>Drag the ball along the parabola to compare instantaneous velocity with gravitational acceleration. The two quantities have independent scales.</desc>
<defs>${glyphs}</defs>
<style>#ball{cursor:grab;touch-action:none;outline:none}#ball:hover .cue,#ball:focus-visible .cue{stroke:#89bce6;stroke-opacity:.55}</style>
<path d="M36 218Q178 -18 320 218" stroke="#bac8d0" stroke-width="1.45" stroke-dasharray="4 5"/>
<g ${attrs('ball')} tabindex="0" role="slider" aria-label="Fraction of flight time" aria-valuemin="0" aria-valuemax="1">
<circle class="cue" r="16" fill="transparent"/>
<circle r="9" stroke="#dfe9ea" fill="#243745" stroke-width="1.5"/>
<g pointer-events="none">
<path ${attrs('tangent')} stroke="#8ec4f0" stroke-width="2.5"/>
<use ${attrs('v')} href="#velocity" color="#8ec4f0"/>
<path id="down" d="M0 0V58M-3.4 50L0 58L3.4 50" stroke="#ecb678" stroke-width="2.5"/>
<use href="#gravity" x="16" y="47" color="#ecb678"/>
<circle r="2.4" fill="#f3eee1"/>
</g>
</g>
<script><![CDATA[(${bind})(document.currentScript.ownerSVGElement,${pose})]]></script></svg>`
}
const svg=draw(glyphs,pose,bind)
const source=`${pose}\n${bind}\n${draw}\nconst glyphs=${JSON.stringify(glyphs)}\nprocess.stdout.write(draw(glyphs,pose,bind))`
module.exports=[{title:'Velocity in free flight',source,svg}]
if(require.main===module){
const fs=require('node:fs')
fs.writeFileSync('output/gallery/Flight.svg',svg)
fs.writeFileSync('output/gallery/Flight.html','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#101010}svg{display:block;width:100%;max-width:570px;margin:auto}</style>\n'+svg)
}
