'use strict'
function toTex(s){
 const named={theta:'\\theta',sin:'\\sin','√2':'\\sqrt{2}', 'ŷ':'\\hat y'}
 if(Object.hasOwn(named,s))return named[s]
 const map={'∫':'\\int ','Σ':'\\Sigma ','∩':'\\cap ','≡':'\\equiv ','ℝ':'\\mathbb{R}','‖':'\\Vert ','∣':'\\mid ','∈':'\\in ','⦃':'\\{','⦄':'\\}','π':'\\pi ','φ':'\\phi ','−':'-',δ:'\\delta ',ε:'\\varepsilon ',τ:'\\tau ',μ:'\\mu ',θ:'\\theta ',Ω:'\\Omega ', 'ν':'\\nu ','→':'\\to ','±':'\\pm ','×':'\\times ','≈':'\\approx ','₁':'_1','₂':'_2','₀':'_0','²':'^2','ᶜ':'^c','′':"'",'°':'^{\\circ}',ŷ:'\\hat y ','√':'\\surd '}
 if(/^[A-Za-z][0-9]$/.test(s))return s[0]+'_'+s[1]
 if(/^(?:[A-Za-z]{3,}|[A-Z][a-z]+)(?:[ -][A-Za-z]+)*$/.test(s))return '\\text{'+s+'}'
 return [...s].map(c=>map[c]??c).join('').replace(/(Re|Im|det|angle|area|distance)\b/g,'\\operatorname{$1}').replace(/\bmm\b/g,'\\,\\mathrm{mm}')
}
// The retained player reconciles the direct children of each drawing group.
// Inserting MathJax paths there makes them look like expired geometry. Keep
// their ink next to that group, in the same SVG coordinate system.
function mount(root,library){
 const ns=root.namespaceURI,placed=new Map()
 const planes=new WeakMap()
 const group=()=>document.createElementNS(ns,'g')
 function container(node){
  const owner=node.parentNode
  if(owner.parentNode?.id!=='canvas')return owner
  let plane=planes.get(owner)
  if(!plane?.isConnected){
   plane=group()
   plane.setAttribute('pointer-events','none')
   plane.setAttribute('aria-hidden','true')
   owner.after(plane)
   planes.set(owner,plane)
  }
  return plane
 }
 function place(node){
  if(node.closest('[data-mml-node]'))return
  const value=node.textContent.trim()
  const x=node.x.animVal[0]?.value||0,y=node.y.animVal[0]?.value||0
  const transform=node.getAttribute('transform')||''
  const key=[value,x,y,transform,node.getAttribute('fill'),node.getAttribute('style'),node.getAttribute('display'),node.getAttribute('opacity'),node.getAttribute('visibility')].join('|')
  let item=placed.get(node)
  const target=container(node)
  if(item?.key===key&&item.layer.parentNode===target){
   // The player also removes attributes it did not create on retained text.
   if(!node.hasAttribute('data-outlined'))node.setAttribute('data-outlined','')
   return
  }
  if(!item){
   const layer=group()
   layer.setAttribute('data-mathjax-label','')
   layer.setAttribute('pointer-events','none')
   placed.set(node,item={layer})
  }
  const {layer}=item
  const exact=Object.hasOwn(library,value)
  if(!exact&&[...value].some(c=>!Object.hasOwn(library,c))){
   layer.remove()
   node.removeAttribute('data-outlined')
   placed.delete(node)
   return
  }
  if(!node.hasAttribute('data-outlined'))node.setAttribute('data-outlined','')
  if(layer.parentNode!==target){
   if(target===node.parentNode)node.after(layer)
   else target.append(layer)
  }
  const style=getComputedStyle(node)
  const size=parseFloat(style.fontSize)||16
  const pieces=exact?[library[value]]:[...value].map(c=>library[c]||[.25,0,0,''])
  const w=pieces.reduce((v,p)=>v+p[0],0)
  const mid=['middle','central'].includes(style.dominantBaseline)
  const dy=mid?(Math.max(0,...pieces.map(p=>p[1]))-Math.max(0,...pieces.map(p=>p[2])))/2:0
  const dx=style.textAnchor==='middle'?-w/2:style.textAnchor==='end'?-w:0
  layer.setAttribute('transform',transform+' translate('+x+' '+y+') scale('+size+') translate('+dx+' '+dy+') scale(.001)')
  layer.setAttribute('color',style.fill)
  for(const attr of ['display','visibility'])layer.setAttribute(attr,style[attr])
  // A transient hover or entrance opacity must not become a permanent value.
  const alpha=target===node.parentNode?style.opacity:node.style.opacity||node.getAttribute('opacity')||'1'
  layer.setAttribute('opacity',alpha)
  if(item.value!==value){
   let u=0
   layer.innerHTML=pieces.map(([advance,,,body])=>{
    const g='<g transform="translate('+u+' 0)">'+body+'</g>'
    u+=advance*1000
    return g
   }).join('')
   item.value=value
  }
  item.key=key
 }
 function paint(){
  for(const [text,item] of placed)if(!text.isConnected){item.layer.remove();placed.delete(text)}
  root.querySelectorAll('text').forEach(place)
 }
 paint()
 const updates=new MutationObserver(records=>{
  if(records.some(r=>{
   if(r.attributeName==='data-outlined')return !r.target.hasAttribute('data-outlined')
   if(r.target.nodeType===3||r.target.localName==='text')return true
   return r.type==='childList'&&[...r.addedNodes,...r.removedNodes].some(n=>n.localName==='text'||n.querySelector?.('text'))
  }))paint()
 })
 updates.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['data-outlined','x','y','transform','fill','display','style','visibility','opacity']})
 const motion=[...root.querySelectorAll('text animate, text animateTransform')]
 if(motion.length)root.ownerDocument.defaultView.requestAnimationFrame(function tick(){
  for(const a of motion)place(a.parentNode)
  requestAnimationFrame(tick)
 })
}

// Text remains readable in inert viewers. Only live documents attach
// the observer, with all outlines compiled offline from bounded labels.
module.exports=function liveMath(svg){
 if(!svg.includes('<script'))return svg
 const poster=svg.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'')
 const keys=new Set()
 for(const [,raw] of poster.matchAll(/<text\b[^>]*>(.*?)<\/text>/gs)){
  const value=raw.replace(/<[^>]*>/g,'').replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&').trim()
  if(value&&value.length<=64&&!/[{}\\$#%&]/.test(value))keys.add(value)
 }
 if(!keys.size)return svg
 if(keys.size>256)throw RangeError('Too many distinct live labels')
 for(const ch of '0123456789−-+.,=')keys.add(ch)
 const library=Object.create(null)
 for(const key of keys){
  try{
   const m=require('./typeset.cjs')(toTex(key))
   library[key]=[m.width,m.ascent,m.depth,m.outline]
  }catch(e){if(!(e instanceof SyntaxError||e instanceof RangeError))throw e}
 }
 const data=JSON.stringify(library).replaceAll('<','\\u003c').replaceAll('>','\\u003e')
 return svg.replace(/<\/svg>\s*$/,()=>'<style>text[data-outlined]{fill-opacity:0!important;stroke-opacity:0!important}</style><script><![CDATA[('+mount+')(document.documentElement,'+data+')]]></script></svg>')
}

// Only consulted after a revision digest mismatch. A normal compile ships
// a single player, and a restored drawing must still match its original hash.
module.exports.previous=function previous(svg){
 if(!svg.includes('data-mathjax-label'))return svg
 return svg.replace('<script><![CDATA[('+mount+')(document.documentElement,',
  ()=>'<script><![CDATA[('+require('./live-math-v1.cjs')+')(document.documentElement,')
}
