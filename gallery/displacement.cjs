'use strict'
const {renderMath}=require('../engine/src/mathjax.js')
const symbols={m:'m',k:'k',zero:'0',position:'x(t)',f:'\\vec{F}_{s}',n:'\\vec{N}',g:'m\\vec{g}'}
const glyphs=Object.entries(symbols).map(([id,tex])=>{
  const m=renderMath(tex)
  return `<g id="${id}" transform="translate(${-9.5*m.width} ${9.5*(m.height-m.depth)}) scale(.019)">${m.svg.slice(m.svg.indexOf('>')+1,-6)}</g>`
}).join('')

// This study lives in the gallery. Its source runs with Node and embeds its own glyphs.
function spring(glyphs,initial=76){
  const origin=205
  const arrow=(x,y,u,v)=>{
    const length=Math.hypot(u-x,v-y)
    if(!length)return ''
    const dx=(u-x)/length,dy=(v-y)/length,h=Math.min(8,length/4)
    const wing=sign=>[u-h*dx+sign*.43*h*dy,v-h*dy-sign*.43*h*dx].join(' ')
    return 'M'+x+' '+y+'L'+u+' '+v+'M'+wing(1)+'L'+u+' '+v+'L'+wing(-1)
  }
  function geometry(d,origin,arrow){
    const x=origin+d,attachment=x-24,force=-1.24*d
    const pitch=(attachment-8-53)/10
    let coil='M40 190H53'
    for(let i=0;i<10;i++){
      const u=53+i*pitch
      coil+='C'+(u+.6*pitch)+' 172 '+(u+.9*pitch)+' 172 '+(u+.5*pitch)+' 190S'+(u+.4*pitch)+' 208 '+(u+pitch)+' 190'
    }
    return {
      mass:{transform:'translate('+x+' 0)','aria-valuenow':d},
      spring:{d:coil+'H'+attachment},
      stiffness:{x:(40+attachment)/2},
      span:{x1:origin,x2:x},
      current:{transform:'translate('+x+' 0)'},
      positionLabel:{display:d?'inline':'none'},
      restoring:{display:d?'inline':'none'},
      force:{d:arrow(-24,190,-24+force,190),'stroke-width':Math.min(2.4,Math.abs(force)/7)},
      forceLabel:{x:-24+force*.58}
    }
  }
  function bind(svg,origin,geometry,arrow){
    const mass=svg.querySelector('#mass')
    const nodes=Object.fromEntries(Object.keys(geometry(0,origin,arrow)).map(id=>[id,svg.querySelector('#'+id)]))
    const localX=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse()).x
    const value=()=>Number(mass.getAttribute('aria-valuenow'))
    function set(d){
      d=Math.max(-90,Math.min(100,Math.round(d)))
      if(d===value())return
      for(const [id,attrs] of Object.entries(geometry(d,origin,arrow))){
        for(const [key,v] of Object.entries(attrs))nodes[id].setAttribute(key,v)
      }
    }
    let offset
    mass.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0)return
      offset=localX(e)-value()
      mass.setPointerCapture(e.pointerId)
      e.preventDefault()
    }
    mass.onpointermove=e=>{if(mass.hasPointerCapture(e.pointerId))set(localX(e)-offset)}
    mass.ondblclick=()=>set(0)
    mass.onkeydown=e=>{
      const step=e.shiftKey?1:2
      const keys={ArrowRight:value()+step,ArrowLeft:value()-step,Home:0}
      if(Object.hasOwn(keys,e.key)){e.preventDefault();set(keys[e.key])}
    }
  }
  const state=geometry(initial,origin,arrow)
  const attrs=id=>'id="'+id+'" '+Object.entries(state[id]).map(([k,v])=>k+'="'+v+'"').join(' ')
  const hatches=Array.from({length:44},(_,i)=>'M'+(42+7*i)+' 214l-6 7'+(i<8?'M40 '+(156+7*i)+'l-7 6':'')).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 75 390 300" fill="none" stroke-linecap="round" stroke-linejoin="round" color="#e3e9e7" style="background:#101010">
<title>Spring displacement</title>
<desc>Drag the mass or use the arrow keys. The dashed block marks equilibrium. Home or a double click on the mass returns it to zero.</desc>
<defs>${glyphs}</defs>
<style>.projection{stroke:#84909b;stroke-dasharray:3 4}#mass{cursor:grab;touch-action:none;outline:none}#mass:active{cursor:grabbing}#mass:is(:hover,:focus-visible) rect{stroke-width:2.4}</style>
<path d="${hatches}" stroke="#89949a"/>
<path d="M40 155V214H355" stroke="currentColor" stroke-width="2"/>
<rect id="equilibrium" x="${origin-24}" y="166" width="48" height="48" fill="#8099aa" fill-opacity=".08" stroke="#92a0a9" stroke-dasharray="4 4"/>
<line id="reference" class="projection" x1="${origin}" y1="190" x2="${origin}" y2="292"/>
<path ${attrs('spring')} stroke="#89bce6" stroke-width="1.6" opacity=".58"/>
<use ${attrs('stiffness')} href="#k" y="155" color="#89bce6"/>
<path d="${arrow(58,292,350,292)}M${origin} 286v12" stroke="#a8b2b9" stroke-width="1.25"/>
<use href="#zero" x="${origin}" y="314"/>
<line ${attrs('span')} y1="292" y2="292" stroke="#74c8b0" stroke-width="2"/>
<g ${attrs('current')} color="#74c8b0">
  <line class="projection" y1="271" y2="291"/>
  <circle cy="292" r="3" fill="currentColor"/>
  <use ${attrs('positionLabel')} href="#position" y="314"/>
</g>
<g ${attrs('mass')} role="slider" aria-label="Displacement" aria-valuemin="-90" aria-valuemax="100" tabindex="0">
  <rect x="-24" y="166" width="48" height="48" fill="#192024" stroke="currentColor" stroke-width="1.5" rx="1.5"/>
  <use href="#m" x="13" y="177"/>
  <g pointer-events="none">
    <path d="${arrow(0,214,0,140)}" stroke="#8ec4f0" stroke-width="3.8"/>
    <use href="#n" x="15" y="135" color="#8ec4f0"/>
    <path d="${arrow(0,190,0,264)}" stroke="#f3eee1" stroke-width="1.7"/>
    <use href="#g" x="24" y="255" color="#f3eee1"/>
    <g ${attrs('restoring')} color="#ecb678">
      <path ${attrs('force')} stroke="currentColor"/>
      <use ${attrs('forceLabel')} href="#f" y="148"/>
      <circle cx="-24" cy="190" r="2.6" fill="currentColor"/>
    </g>
    <circle cy="214" r="2.6" fill="#8ec4f0"/>
    <circle cy="190" r="2.6" fill="#f3eee1"/>
  </g>
</g>
<script><![CDATA[(${bind})(document.currentScript.ownerSVGElement,${origin},${geometry},${arrow})]]></script></svg>`
}
const svg=spring(glyphs)
const source=`${spring}\nconst glyphs=${JSON.stringify(glyphs)}\nprocess.stdout.write(spring(glyphs))`
module.exports=[{title:'Spring displacement',source,svg}]
