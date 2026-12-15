// The disk maps to itself. Opposite horizontal chords have the same image.
const {renderMath}=require('../engine/src/mathjax.js')
const glyphs=Object.entries({z:'z',opposite:'-z',w:'w',map:'w=z^2'}).map(([id,tex])=>{
  const m=renderMath(tex)
  return `<g id="${id}" transform="translate(${-9.5*m.width} ${9.5*(m.height-m.depth)}) scale(.019)">${m.svg.slice(m.svg.indexOf('>')+1,-6)}</g>`
}).join('')
function chord(b,mapped){
  const r=Math.sqrt(Math.max(0,1-b*b))
  if(!mapped)return `M${-100*r} ${-100*b}H${100*r}`
  // (t+ib)^2 over [-r,r] is an exact quadratic Bezier.
  const x=100*(r*r-b*b),y=200*r*b
  return `M${x} ${y}Q-100 0 ${x} ${-y}`
}
function pose(x,y,chord){
  const at=(x,y)=>({transform:`translate(${100*x} ${-100*y})`})
  return {
    first:at(x,y),second:at(-x,-y),image:at(x*x-y*y,2*x*y),
    pair:{d:chord(y,false)+chord(-y,false)},
    parabola:{d:chord(y,true)},
    negative:{opacity:Math.min(1,Math.hypot(x,y)*8)}
  }
}
function bind(svg,pose,chord){
  const disk=svg.querySelector('#disk')
  let x=.5,y=.45
  function move(a,b){
    const norm=Math.max(1,Math.hypot(a,b))
    x=a/norm;y=b/norm
    for(const [id,attrs] of Object.entries(pose(x,y,chord))){
      const node=svg.querySelector('#'+id)
      for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v)
    }
  }
  for(const [id,sign] of [['first',1],['second',-1]]){
    const node=svg.querySelector('#'+id)
    const local=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(disk.getScreenCTM().inverse())
    let dx,dy
    node.onpointerdown=e=>{
      const p=local(e)
      dx=p.x-sign*100*x;dy=p.y+sign*100*y
      node.setPointerCapture(e.pointerId);e.preventDefault()
    }
    node.onpointermove=e=>{
      if(!node.hasPointerCapture(e.pointerId))return
      const p=local(e)
      move(sign*(p.x-dx)/100,-sign*(p.y-dy)/100)
    }
    node.onkeydown=e=>{
      const d=(e.shiftKey ? .01 : .05)*sign
      const next={Home:[.5,.45],ArrowRight:[x+d,y],ArrowLeft:[x-d,y],ArrowUp:[x,y+d],ArrowDown:[x,y-d]}[e.key]
      if(next){e.preventDefault();move(...next)}
    }
  }
}
function draw(glyphs,pose,bind,chord){
const state=pose(.5,.45,chord)
const attrs=id=>'id="'+id+'" '+Object.entries(state[id]).map(([k,v])=>k+'="'+v+'"').join(' ')
function grid(mapped){
  const lines=[.33,.67].flatMap(b=>mapped?[b]:[b,-b]).map(b=>chord(b,mapped)).join('')
  return `<circle r="100" stroke="#a9b9c3" stroke-width="1.15"/>
  <path d="${lines}" stroke="#e9b46b" stroke-opacity=".44"/>
  <path d="${lines}" transform="${mapped?'scale(-1 1)':'rotate(90)'}" stroke="#83bcec" stroke-opacity=".52"/>
  <path d="${mapped?'M-100 0H100':'M-100 0H100M0 -100V100'}" stroke="#bbc7ce" stroke-opacity=".52"/>
  <circle r="1.9" fill="#dae4ea"/>`
}
return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 290" fill="none" stroke-linecap="round" style="background:#101010">
<title>Squaring on the complex unit disk</title>
<desc>Drag either point on the left. The two opposite points share one image. The highlighted chords map to the same parabola.</desc>
<defs>${glyphs}</defs>
<style>.handle{cursor:grab;touch-action:none;outline:none}.handle:hover .cue,.handle:focus-visible .cue{stroke:#f3eee1;stroke-opacity:.55}</style>
<g id="disk" transform="translate(149 145)">
${grid(false)}
<path ${attrs('pair')} stroke="#efb566" stroke-width="1.9"/>
<g ${attrs('first')} class="handle" tabindex="0" aria-label="Complex number">
<circle class="cue" r="13" fill="transparent"/><circle r="4.3" fill="#fff1d9"/>
<use href="#z" x="0" y="-14" color="#fff1d9"/></g>
<g ${attrs('second')} class="handle" tabindex="0" aria-label="Opposite complex number">
<circle class="cue" r="13" fill="transparent"/><circle r="4.3" fill="#fff1d9"/>
<use ${attrs('negative')} href="#opposite" x="0" y="14" color="#fff1d9"/></g>
</g>
<use href="#map" x="320" y="127" color="#e3e9e7"/>
<path d="M283 151H357M349 147L357 151L349 155" stroke="#e3e9e7" stroke-width="1.5"/>
<g transform="translate(491 145)">
${grid(true)}
<path ${attrs('parabola')} stroke="#efb566" stroke-width="1.9"/>
<g ${attrs('image')}><circle r="4.3" fill="#fff1d9"/>
<use href="#w" x="4" y="-16" color="#fff1d9"/></g>
</g>
<script><![CDATA[(${bind})(document.currentScript.ownerSVGElement,${pose},${chord})]]></script></svg>`
}
const svg=draw(glyphs,pose,bind,chord)
const source=`${chord}\n${pose}\n${bind}\n${draw}\nconst glyphs=${JSON.stringify(glyphs)}\nprocess.stdout.write(draw(glyphs,pose,bind,chord))`
module.exports=[{title:'Squaring on the complex unit disk',source,svg}]
if(require.main===module){
const fs=require('node:fs')
fs.writeFileSync('output/gallery/SquareMap.svg',svg)
fs.writeFileSync('output/gallery/SquareMap.html','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#101010}svg{display:block;width:100%;max-width:810px;margin:auto}</style>\n'+svg)
}
