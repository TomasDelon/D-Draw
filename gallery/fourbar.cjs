// Fixed pivots O and D. The coupler carries a probe P at adjustable local coordinates.
const {renderMath}=require('../engine/src/mathjax.js')
const glyphs=Object.entries({o:'O',a:'A',b:'B',d:'D',p:'P',vp:'\\vec v_P'}).map(([id,tex])=>{
  const m=renderMath(tex)
  return `<g id="${id}" transform="translate(${-9.5*m.width} ${9.5*(m.height-m.depth)}) scale(.019)">${m.svg.slice(m.svg.indexOf('>')+1,-6)}</g>`
}).join('')
function arrow(x,y){
  const l=Math.hypot(x,y)
  if(l<1e-8)return {d:''}
  const k=Math.min(8/l,.3)
  return {d:`M0 0L${x} ${y}M${x-k*(x+.43*y)} ${y-k*(y-.43*x)}L${x} ${y}L${x-k*(x-.43*y)} ${y-k*(y+.43*x)}`,'stroke-width':Math.min(2.6,l/6)}
}
function solve(t,u,v){
  const x=55*Math.cos(t),y=55*Math.sin(t),dist=Math.hypot(160-x,y)
  const phi=Math.atan2(-y,160-x)-Math.acos((dist*dist+132**2-90**2)/(264*dist))
  const c=Math.cos(phi),s=Math.sin(phi),b=x+132*c,k=y+132*s
  const p=x+u*c+v*s,q=y+u*s-v*c
  // Differentiate the rocker length constraint for unit clockwise input speed.
  const omega=((b-160)*y-k*x)/(132*(k*c-(b-160)*s))
  return {x,y,b,k,p,q,c,s,dx:-y-omega*(q-y),dy:x+omega*(p-x)}
}
function pose(t,u,v,solve,arrow,trace){
  const {x,y,b,k,p,q,dx,dy}=solve(t,u,v)
  const vx=.46*dx,vy=.46*dy
  const tr=(x,y)=>({transform:`translate(${x} ${y})`})
  const state={
    crank:{x2:x,y2:y},rocker:{x2:b,y2:k},
    plate:{d:`M${x} ${y}L${b} ${k}L${p} ${q}Z`},
    pin:{...tr(x,y),'aria-valuenow':t*180/Math.PI},
    joint:tr(b,k),probe:tr(p,q),
    speed:arrow(vx,vy),speedLabel:{x:vx+20,y:vy+15,opacity:Math.min(1,Math.hypot(vx,vy)/12)}
  }
  if(trace){
    let d=''
    for(let i=0;i<720;i++){
      const pt=solve(i*Math.PI/360,u,v)
      d+=(i?'L':'M')+pt.p.toFixed(3)+' '+pt.q.toFixed(3)
    }
    state.trace={d:d+'Z'}
  }
  return state
}
function bind(svg,initial,pose,solve,arrow){
  let [t,u,v]=initial
  function render(trace){
    t=(t+2*Math.PI)%(2*Math.PI)
    for(const [id,attrs] of Object.entries(pose(t,u,v,solve,arrow,trace))){
      const node=svg.querySelector('#'+id)
      for(const [key,val] of Object.entries(attrs))node.setAttribute(key,val)
    }
  }
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
  const local=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
  for(const id of ['pin','probe']){
    const node=svg.querySelector('#'+id),probe=id==='probe'
    let ox,oy
    node.onpointerdown=e=>{
      const pt=local(e),m=node.transform.baseVal.getItem(0).matrix
      ox=pt.x-m.e;oy=pt.y-m.f
      node.setPointerCapture(e.pointerId);e.preventDefault()
    }
    node.onpointermove=e=>{
      if(!node.hasPointerCapture(e.pointerId))return
      const pt=local(e),X=pt.x-ox,Y=pt.y-oy
      if(probe){
        const {x,y,c,s}=solve(t,u,v)
        u=clamp((X-x)*c+(Y-y)*s,55,192)
        v=clamp((X-x)*s-(Y-y)*c,30,120)
      }else if(Math.hypot(X,Y)>4)t=Math.atan2(Y,X)
      render(probe)
    }
    node.onkeydown=e=>{
      if(e.key==='Home')[t,u,v]=initial
      else if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){
        const sign=['ArrowRight','ArrowUp'].includes(e.key)?1:-1
        if(!probe)t+=sign*Math.PI/180
        else if(['ArrowRight','ArrowLeft'].includes(e.key))u=clamp(u+sign,55,192)
        else v=clamp(v+sign,30,120)
      }else return
      e.preventDefault();render(probe||e.key==='Home')
    }
  }
}
function draw(glyphs,pose,bind,arrow,solve){
const initial=[240*Math.PI/180,184,83]
const state=pose(...initial,solve,arrow,true)
const attrs=id=>'id="'+id+'" '+Object.entries(state[id]).map(([k,v])=>k+'="'+v+'"').join(' ')
const support=(x,id)=>`<g transform="translate(${x} 0)">
<path d="M-12 15L0 0L12 15ZM-16 15H16" fill="#192024" stroke="#a0afb4" stroke-width="1.3"/>
<path d="M-11 15l-5 5M-4 15l-5 5M3 15l-5 5M10 15l-5 5" stroke="#819099"/>
<circle r="5" fill="#101010" stroke="#e3e9e7" stroke-width="2"/>
<use href="#${id}" x="${x?18:-18}" y="-3" color="#e3e9e7"/></g>`
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-98 -266 368 350" fill="none" stroke-linecap="round" stroke-linejoin="round" style="background:#101010">
<title>Four-bar linkage and coupler curve</title>
<desc>Drag A about O or reposition P on the coupler. Velocity assumes constant clockwise input rotation and a fixed probe. Home resets the configuration.</desc>
<defs>${glyphs}</defs>
<style>.handle{cursor:grab;touch-action:none;outline:none}.handle:hover .cue,.handle:focus-visible .cue{stroke:#89bce6;stroke-opacity:.55}</style>
<circle r="55" stroke="#819099" stroke-dasharray="3 5"/>
<path ${attrs('trace')} stroke="#ecb678" stroke-width="1.55" stroke-dasharray="4 4"/>
<line ${attrs('crank')} stroke="#74c8b0" stroke-width="6"/>
<line ${attrs('rocker')} x1="160" y1="0" stroke="#8ec4f0" stroke-width="6"/>
<path ${attrs('plate')} stroke="#d3dddf" stroke-width="2" fill="#99c6df" fill-opacity=".09"/>
${support(0,'o')}${support(160,'d')}
<g ${attrs('joint')}><circle r="4.3" fill="#101010" stroke="#d3dddf" stroke-width="2"/>
<use href="#b" x="16" y="-8" color="#e3e9e7"/></g>
<g ${attrs('pin')} class="handle" role="slider" aria-label="Crank angle in degrees" aria-valuemin="0" aria-valuemax="360" tabindex="0">
<circle class="cue" r="15" fill="transparent"/>
<circle r="4.7" fill="#74c8b0" stroke="#101010" stroke-width="1.4"/>
<use href="#a" x="-17" y="-7" color="#e3e9e7"/></g>
<g ${attrs('probe')} class="handle" tabindex="0" aria-label="Probe position on coupler">
<circle class="cue" r="15" fill="transparent"/>
<g pointer-events="none">
<path ${attrs('speed')} stroke="#ecb678"/>
<circle r="4.5" fill="#ecb678"/>
<use href="#p" x="-15" y="-10" color="#ecb678"/>
<use ${attrs('speedLabel')} href="#vp" color="#ecb678"/>
</g></g>
<script><![CDATA[(${bind})(document.currentScript.ownerSVGElement,${JSON.stringify(initial)},${pose},${solve},${arrow})]]></script></svg>`
}
const svg=draw(glyphs,pose,bind,arrow,solve)
const source=`${arrow}\n${solve}\n${pose}\n${bind}\n${draw}\nconst glyphs=${JSON.stringify(glyphs)}\nprocess.stdout.write(draw(glyphs,pose,bind,arrow,solve))`
module.exports=[{title:'Four-bar linkage and coupler curve',source,svg}]
if(require.main===module){
const fs=require('node:fs')
fs.writeFileSync('output/gallery/FourBar.svg',svg)
fs.writeFileSync('output/gallery/FourBar.html','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#101010}svg{display:block;width:100%;max-width:510px;margin:auto}</style>\n'+svg)
}
