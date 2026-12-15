// Point mass on a massless inextensible string, released from rest.
const {renderMath}=require('../engine/src/mathjax.js')
const glyphs=Object.entries({angle:'\\theta_0',pull:'\\vec T',weight:'m\\vec g'}).map(([id,tex])=>{
  const m=renderMath(tex)
  return `<g id="${id}" transform="translate(${-9.5*m.width} ${9.5*(m.height-m.depth)}) scale(.019)">${m.svg.slice(m.svg.indexOf('>')+1,-6)}</g>`
}).join('')
function pose(degrees){
  const a=degrees*Math.PI/180,s=Math.sin(a),c=Math.cos(a)
  const x=200+154*s,y=44+154*c,t=68*c
  const head=Math.min(8,t/4)
  return {
    string:{x2:x,y2:y},
    arc:{d:degrees?`M200 86A42 42 0 0 ${degrees>0?0:1} ${200+42*s} ${44+42*c}`:''},
    theta:{x:200+60*Math.sin(a/2),y:44+60*Math.cos(a/2),opacity:Math.min(1,Math.abs(degrees)/12)},
    particle:{transform:`translate(${x} ${y})`,'aria-valuenow':degrees},
    tension:{transform:`rotate(${-degrees})`,d:`M0 0V${-t}M${-.42*head} ${head-t}L0 ${-t}L${.42*head} ${head-t}`,'stroke-width':Math.min(2.4,t/6)},
    // Keep a constant offset in the string frame, including through vertical.
    T:{x:-t*s+22*c,y:-t*c-22*s,opacity:Math.min(1,t/12)},
    W:{x:24}
  }
}
function bind(svg,pose){
  const bob=svg.querySelector('#particle')
  function set(a){
    for(const [id,attrs] of Object.entries(pose(Math.max(-90,Math.min(90,a))))){
      const node=svg.querySelector('#'+id)
      for(const [key,value] of Object.entries(attrs))node.setAttribute(key,value)
    }
  }
  bob.onpointerdown=e=>{bob.setPointerCapture(e.pointerId);e.preventDefault()}
  bob.onpointermove=e=>{
    if(!bob.hasPointerCapture(e.pointerId))return
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    set(Math.atan2(p.x-200,Math.max(0,p.y-44))*180/Math.PI)
  }
  bob.onkeydown=e=>{
    const a=Number(bob.getAttribute('aria-valuenow'))
    const next={Home:0,ArrowLeft:a-1,ArrowRight:a+1}[e.key]
    if(next!==undefined){e.preventDefault();set(next)}
  }
}
function draw(glyphs,pose,bind){
const initial=pose(37)
const attrs=id=>'id="'+id+'" '+Object.entries(initial[id]).map(([k,v])=>k+'="'+v+'"').join(' ')
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" fill="none" stroke-linecap="round" stroke-linejoin="round" style="background:#101010">
<title>Pendulum at release</title>
<desc>Drag the point mass along its circular path to choose the angle of release from rest. Weight and tension share a force scale.</desc>
<defs>${glyphs}</defs>
<style>#particle{cursor:grab;touch-action:none}#particle:hover circle:first-child,#particle:focus-visible circle:first-child{stroke:#89bce6;stroke-opacity:.55}</style>
<path d="M200 44V198" stroke="#85929b" stroke-dasharray="3 4"/>
<path d="${Array.from({length:13},(_,i)=>'M'+(158+7*i)+' 37l6 -7').join('')}" stroke="#87939a"/>
<path d="M155 37H245M200 37V44" stroke="#e3e9e7" stroke-width="1.8"/>
<line x1="200" y1="44" ${attrs('string')} stroke="#e3e9e7" stroke-width="1.6"/>
<circle cx="200" cy="44" r="3" fill="#e3e9e7"/>
<path ${attrs('arc')} stroke="#74c8b0" stroke-width="1.6"/>
<use ${attrs('theta')} href="#angle" color="#74c8b0"/>
<g ${attrs('particle')} tabindex="0" role="slider" aria-label="Release angle in degrees" aria-valuemin="-90" aria-valuemax="90">
<circle r="16" fill="transparent"/>
<circle r="11" fill="#233848" stroke="#89bce6" stroke-width="1.5"/>
<path ${attrs('tension')} stroke="#ecb678"/>
<path d="M0 0V68M-3.36 60L0 68L3.36 60" stroke="#f3eee1" stroke-width="2.4"/>
<circle r="2.4" fill="#f3eee1"/>
<use ${attrs('T')} href="#pull" color="#ecb678"/>
<use ${attrs('W')} href="#weight" y="58" color="#f3eee1"/>
</g>
<script><![CDATA[(${bind})(document.currentScript.ownerSVGElement,${pose})]]></script></svg>`
}
const svg=draw(glyphs,pose,bind)
const source=`${pose}\n${bind}\n${draw}\nconst glyphs=${JSON.stringify(glyphs)}\nprocess.stdout.write(draw(glyphs,pose,bind))`
module.exports=[{title:'Pendulum at release',source,svg}]
module.exports.pose=pose
if(require.main===module){
const fs=require('node:fs')
fs.writeFileSync('output/gallery/Release.svg',svg)
fs.writeFileSync('output/gallery/Release.html','<!doctype html><style>body{margin:0;background:#101010}svg{display:block;width:100%;max-width:570px;margin:auto}</style>\n'+svg)
}
