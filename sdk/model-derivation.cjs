// An equation is an authored sequence of typeset terms and links, not a proof engine.
const {mathNote}=require('./math-note.cjs')
function parse(tokens){
 if(tokens.length<3||tokens.length>24||!tokens.includes('='))throw TypeError('Use derive(A:a,+,B:b,=,C:c) with 3–24 terms')
 return tokens.map(token=>{
  const match=/^([A-Z]\w*):(.+)$/.exec(token)
  if(!match&&!/^(?:[=+×÷−-]|[0-9]+(?:\.\d+)?)$/.test(token))throw TypeError('Use a linked term Name:notation, number or operator in derive')
  const text=match?match[2]:token==='-'?'−':token
  if(text.length>64||/[<>:]/.test(text))throw TypeError('Use short mathematical terms')
  return {object:match?.[1]??null,text}
 })
}
function interact(){
 const root=document.currentScript.ownerSVGElement
 const rows=[...root.querySelectorAll('[data-equation]')]
 let index=0
 function select(id){
  if(id)root.setAttribute('data-selected-term',id)
  else root.removeAttribute('data-selected-term')
  for(const term of root.querySelectorAll('[data-term]'))term.setAttribute('aria-pressed',String(term.dataset.term===id))
 }
 function step(next,focus){
  rows[index].setAttribute('display','none')
  index=(next+rows.length)%rows.length
  rows[index].removeAttribute('display')
  select(null)
  if(focus)rows[index].querySelector('[data-next]').focus()
 }
 root.addEventListener('pointerdown',e=>{
  if(e.target.closest('[data-equation]'))e.stopImmediatePropagation()
 },true)
 function activate(el){
  if(el.hasAttribute('data-next'))step(index+1,true)
  else select(root.getAttribute('data-selected-term')===el.dataset.term?null:el.dataset.term)
 }
 root.addEventListener('click',e=>{
  const el=e.target.closest('[data-term],[data-next]')
  if(el)activate(el)
 })
 root.addEventListener('keydown',e=>{
  if(e.key==='Home'){step(0,false);return}
  if(e.key==='Escape'){select(null);return}
  const el=e.target.closest('[data-term],[data-next]')
  if(!el)return
  if(e.key==='Enter'||e.key===' ')activate(el)
  else if(rows.length>1&&['ArrowRight','ArrowLeft'].includes(e.key))step(index+(e.key==='ArrowRight'?1:-1),true)
  else return
  e.preventDefault()
  e.stopImmediatePropagation()
 },true)
}
function render(rows,data,format,phase,seconds,ink){
 const live=format==='interactive-svg',motion=format==='animated-svg'
 const n=rows.length-1
 const at=t=>n-Math.abs(n-Math.floor(t*2*n+.5))
 const index=phase===undefined?(live||motion?0:n):at(phase)
 const stages=Array.from({length:2*n+2},(_,i)=>i===0?0:i===2*n+1?1:(i-.5)/(2*n))
 const ids=new Set()
 let content=''
 for(const [i,row] of rows.entries()){
  const terms=row.map(({object,text})=>{
   if(object)ids.add(object)
   const size={}
   const glyph=mathNote(text,0,0,object?data.styles[object].color:ink,26,false,size)
   return {object,text,glyph,width:Math.max(40,size.width+18),height:size.height}
  })
  let x=(data.width-terms.reduce((s,t)=>s+t.width,0))/2
  if(x<8||terms.some(t=>t.height>60))throw RangeError('Shorten the equation or split it into smaller steps')
  if(!live&&!motion&&i!==index)continue
  content+='<g data-equation="'+i+'"'+(i!==index?(live?' display="none"':' visibility="hidden"'):'')+'>'
  if(motion&&n){
   const values=stages.map(t=>at(t)===i?'visible':'hidden')
   content+='<animate attributeName="visibility" calcMode="discrete" dur="'+seconds+'s" keyTimes="'+stages.join(';')+'" values="'+values.join(';')+'" repeatCount="indefinite"/>'
  }
  for(const {object,text,glyph,width} of terms){
   const next=n&&text==='='
   const attrs=object?' data-term="'+object+'"':next?' data-next=""':''
   const button=live&&attrs?' tabindex="0" role="button" cursor="pointer" '+(object?'aria-pressed="false" aria-label="Highlight '+object+'"':'aria-label="Next equation, step '+(i+1)+' of '+rows.length+'"'):''
   content+='<g transform="translate('+(x+width/2)+' 418)"'+attrs+button+'>'
   if(button)content+='<rect x="'+(-width/2)+'" y="-30" width="'+width+'" height="60" fill="transparent"/>'
   content+=glyph+'</g>'
   x+=width
  }
  content+='</g>'
 }
 if(live){
  content+='<style>'+Array.from(ids,k=>'svg[data-selected-term="'+k+'"] [data-stage] [data-object]:not([data-object="'+k+'"]){opacity:.32}').join('')+'[data-term]:focus-visible,[data-next]:focus-visible{outline:2px solid '+ink+'}</style><script><![CDATA[;('+interact+')()]]></script>'
 }
 return {content,observation:{index,terms:rows[index]}}
}
module.exports={parse,render}
