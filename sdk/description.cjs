// Accessible text belongs to the figure, outside the visible artwork.
// Discrete overlay labels are computed from the same execution as the drawing.
function parse(source){
 const line=/^describe\(\s*((?:"(?:[^"\\\n]|\\.)*"\s*,\s*){0,2}"(?:[^"\\\n]|\\.)*")\s*\)[ \t]*[;\n]/.exec(source)
 if(!line)throw TypeError('Use describe("Title","Relationship","Controls") before the drawing')
 let parts
 try{parts=JSON.parse('['+line[1]+']')}catch{throw TypeError('Invalid describe string')}
 if(parts.some(s=>!s.trim()||s.length>512||/[\u0000-\u001f\ud800-\udfff\ufffe\uffff]/u.test(s)))throw TypeError('Use nonempty describe strings up to 512 characters')
 return {parts,rest:source.slice(line[0].length).trimStart()}
}
function attach(){
 const root=document.currentScript.ownerSVGElement
 const status=root.querySelector('[data-dd-status]')
 const items=Array.from(root.querySelectorAll('[data-dd-state]'))
 const notify=()=>{
  const active=items.find(n=>n.getAttribute('display')!=='none')
  if(active&&status.textContent!==active.dataset.ddState)status.textContent=active.dataset.ddState
 }
 const observer=new MutationObserver(notify)
 for(const el of items)observer.observe(el,{attributes:true,attributeFilter:['display']})
}
const encode=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function apply(svg,source,[title,relation,controls]){
 const live=svg.includes('<script')
 let status=''
 if(/^graph\(/.test(source)&&svg.includes('data-step="')){
  const {walk}=require('./graph.cjs').parseGraph(source)
  if(walk&&typeof walk.word==='string'){
   const word=Array.from(walk.word)
   svg=svg.replace(/data-step="(\d+)"/g,(attr,n)=>{
    const i=Number(n),states=walk.steps?.[i]?.states??[walk.vertices[i]]
    const step='Step '+i+' of '+word.length+'. Active states: '+(states.join(', ')||'none')+'. '
      +(i<word.length?'Next symbol: '+word[i]+'.':walk.accepted?'Accepted.':'Rejected.')
    if(!status)status=encode(step)
    return attr+' data-dd-state="'+encode(step)+'"'
   })
  }
 }
 const description=[relation,live?controls:null].filter(Boolean).map(encode)
 if(!live&&status)description.push(status)
 const summary=description.join(' ')
 svg=svg.replace(/^<svg\b([^>]*)>(?:<title>[^<]*<\/title>)?/,(_,attrs)=>{
  const root=attrs.replace(/ aria-(?:label|labelledby|description)="[^"]*"/g,'')
  return '<svg'+root+' aria-label="'+encode(title)+'"'+(summary?' aria-description="'+summary+'"':'')+'><title>'+encode(title)+'</title>'
 })
 // Some controls own their first desc for warnings. Keep it in place.
 if(summary)svg=svg.replace(/<\/svg>\s*$/,()=>'<desc>'+summary+'</desc></svg>')
 if(live&&status){
  const readout='<text data-dd-status="" role="status" aria-live="polite" aria-atomic="true" x="-10000" y="-10000">'+status+'</text>'
  svg=svg.replace(/<\/svg>\s*$/,()=>readout+'<script><![CDATA[;('+attach+')()]]></script></svg>')
 }
 return svg
}
module.exports={parse,apply}
