// A changing path topology or label has no continuous SVG attribute tween.
// Keep invariant layers in paint order and share each sampled state on both
// halves of the reversible timeline.
module.exports=function frames(keys,seconds,markup,compact=false,cycle=false){
 // Reuse material declarations while preserving every facet in paint order.
 const palette=new Map(),finishes=new Map(),facets=new Map()
 function encode(shape){
  const a=shape.attrs
  if(a['data-facet']!==undefined&&/^#[0-9a-f]{6}$/i.test(a.fill)){
   const key=a.fill+';fill-opacity:'+a['fill-opacity']
   if(!facets.has(key))facets.set(key,'mf'+facets.size)
   return '<path class="'+facets.get(key)+'" d="'+a.d+'"/>'
  }
  if(compact&&a['data-shade']!==undefined&&/^url\(#finish-\w+-\d+\)$/.test(a.fill)){
   const key=a.fill+';stroke:'+a.fill+';stroke-width:'+a['stroke-width']+(a['fill-rule']==='evenodd'?';fill-rule:evenodd':'')
   if(!finishes.has(key))finishes.set(key,'finish'+finishes.size)
   return '<path class="'+finishes.get(key)+'" d="'+a.d+'"/>'
  }
  if(!compact||a['data-shade']===undefined||!/^#[0-9a-f]{6}$/i.test(a.fill))return markup([shape])
  if(!palette.has(a.fill))palette.set(a.fill,'dd'+a.fill.slice(1))
  return '<path class="'+palette.get(a.fill)+'" d="'+a.d+'"/>'
 }
 const steps=keys.length-1
 const duration=cycle?steps:2*steps
 const rows=keys.map(shapes=>shapes.map(encode))
 const start=rows[0]
 let first=0,last=0
 while(first<start.length&&rows.every(row=>row[first]===start[first]))first++
 while(rows.every(row=>row.length>first+last&&row.at(-1-last)===start.at(-1-last)))last++
 const groups=new Map()
 for(let i=0;i<rows.length;i++){
  const body=rows[i].slice(first,rows[i].length-last).join('')
  if(!body)continue
  if(!groups.has(body))groups.set(body,[])
  groups.get(body).push(i)
 }
 const output=[start.slice(0,first).join('')]
 for(const [body,indices] of groups){
  const indicesSet=new Set(indices)
  const values=[],times=[]
  for(let i=0;i<duration;i++){
   const value=indicesSet.has(Math.min(i,2*steps-i))?'inline':'none'
   if(values.at(-1)===value)continue
   times.push(i/duration)
   values.push(value)
  }
  if(!values.includes('inline'))continue
  times.push(1);values.push(values[0])
  output.push('<g data-frame="'+indices[0]+'" display="'+values[0]+'">'+body+
   '<animate attributeName="display" calcMode="discrete" dur="'+seconds+'s" repeatCount="indefinite" values="'+values.join(';')+'" keyTimes="'+times.join(';')+'"/></g>')
 }
 output.push(start.slice(start.length-last).join(''))
 if(facets.size){
  const rules=Array.from(facets,([style,id])=>'[data-stage] path.'+id+'{fill:'+style+';stroke:none}')
  output.unshift('<style>'+rules.join('')+'</style>')
 }
 if(palette.size||finishes.size){
  const rules=Array.from(palette,([color,id])=>'[data-stage] path.'+id+'{fill:'+color+';stroke:'+color+';stroke-width:.55}')
  for(const [paint,id] of finishes)rules.push('[data-stage] path.'+id+'{fill:'+paint+'}')
  output.unshift('<style id="dd-shade-palette">'+rules.join('')+'</style>')
 }
 return output.join('')
}
