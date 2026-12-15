'use strict'
const {renderMath}=require('../engine/src/mathjax.js')

// Use TeX even on machines without mathematical fonts. The atlas ships
// outlines once, shared by every iframe. Input is from the checked-in studies.
function toTex(s){
 const named={theta:'\\theta',f_equals_T2:'T_2',Upper_arc:'',sin:'\\sin', '√2':'\\sqrt{2}', 'ŷ':'\\hat y'}
 if(Object.hasOwn(named,s))return named[s]
 const map={'∫':'\\int ','Σ':'\\Sigma ','∩':'\\cap ','≡':'\\equiv ','ℝ':'\\mathbb{R}','‖':'\\Vert ','∣':'\\mid ','∈':'\\in ','⦃':'\\{','⦄':'\\}','π':'\\pi ','φ':'\\phi ','−':'-',δ:'\\delta ',ε:'\\varepsilon ',τ:'\\tau ',μ:'\\mu ',θ:'\\theta ',Ω:'\\Omega ', 'ν':'\\nu ','→':'\\to ','±':'\\pm ','×':'\\times ','≈':'\\approx ','₁':'_1','₂':'_2','₀':'_0','²':'^2','ᶜ':'^c','′':"'",'°':'^{\\circ}',ŷ:'\\hat y ','√':'\\surd '}
 if(/^[A-Za-z][0-9]$/.test(s))return s[0]+'_'+s[1]
 if(/^(?:[A-Za-z]{3,}|[A-Z][a-z]+)(?:[ -][A-Za-z]+)*$/.test(s))return '\\text{'+s+'}'
 return [...s].map(c=>map[c]??c).join('').replace(/(Re|Im|det|angle|area|distance)\b/g,'\\operatorname{$1}').replace(/\bmm\b/g,'\\,\\mathrm{mm}')
}
function glyphs(rows){
 const {gunzipSync}=require('node:zlib')
 const labels=new Set('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789−-+×≈=.,()[]/°±→δεΩμτθ′²₁₂₀|∫Σ∩≡ℝ‖∣∈⦃⦄πφ<>')
 for(const r of rows){
  const svg=gunzipSync(Buffer.from(r.svg,'base64')).toString().replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'')
  for(const [,label] of svg.matchAll(/<text\b[^>]*>(.*?)<\/text>/gs)){
   const s=label.replace(/<[^>]*>/g,'').replaceAll('&lt;','<').replaceAll('&gt;','>').trim()
   if(s)labels.add(s)
  }
 }
 const out={}
 for(const label of labels){
  const tex=toTex(label)
  if(!tex)continue
  const m=renderMath(tex)
  if(m.svg.includes('<text'))throw Error('Missing MathJax glyph for '+label)
  out[label]=[m.width,m.height,m.depth,m.svg.slice(m.svg.indexOf('>')+1,-6)]
 }
 return out
}

// Keep the original text's geometry available to the existing drag and
// animation code. Only paths are painted. A change to a label updates its
// adjacent outline without laying out the rest of the drawing.
function mount(root,library){
 const ns=root.namespaceURI,placed=new Map()
 const group=()=>document.createElementNS(ns,'g')
 function place(node){
  if(node.closest('[data-mml-node]'))return
  const value=node.textContent.trim()
  const x=node.x.animVal[0]?.value||0,y=node.y.animVal[0]?.value||0
  const transform=node.getAttribute('transform')||''
  const key=[value,x,y,transform,node.getAttribute('fill'),node.getAttribute('style'),node.getAttribute('display'),node.getAttribute('opacity'),node.getAttribute('visibility')].join('|')
  let item=placed.get(node)
  if(item?.key===key&&item.layer.parentNode===node.parentNode)return
  if(!item){
   const layer=group()
   layer.setAttribute('data-mathjax-label','')
   layer.setAttribute('pointer-events','none')
   placed.set(node,item={layer})
  }
  const {layer}=item
  if(layer.parentNode!==node.parentNode)node.after(layer)
  const style=getComputedStyle(node)
  const size=parseFloat(style.fontSize)||16
  const pieces=Object.hasOwn(library,value)?[library[value]]:[...value].map(c=>library[c]||[.25,0,0,''])
  const w=pieces.reduce((v,p)=>v+p[0],0)
  const mid=['middle','central'].includes(style.dominantBaseline)
  const dy=mid?(Math.max(0,...pieces.map(p=>p[1]))-Math.max(0,...pieces.map(p=>p[2])))/2:0
  const dx=style.textAnchor==='middle'?-w/2:style.textAnchor==='end'?-w:0
  layer.setAttribute('transform',transform+' translate('+x+' '+y+') scale('+size+') translate('+dx+' '+dy+') scale(.001)')
  layer.setAttribute('color',style.fill)
  for(const attr of ['display','visibility','opacity'])layer.setAttribute(attr,style[attr])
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
  if(records.some(r=>r.target.nodeType===3||r.target.localName==='text'||[...r.addedNodes,...r.removedNodes].some(n=>n.localName==='text'||n.querySelector?.('text'))))paint()
 })
 updates.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['x','y','transform','fill','display','style','visibility','opacity']})
 const motion=[...root.querySelectorAll('text animate, text animateTransform')]
 if(motion.length)root.ownerDocument.defaultView.requestAnimationFrame(function tick(){
  for(const a of motion)place(a.parentNode)
  requestAnimationFrame(tick)
 })
}
module.exports={glyphs,mount}
