'use strict'
// Snapshot adapters for authors. The output is ordinary editable D Draw.
const root=process.env.DDRAW_SDK||'../sdk'
const sdk=require(root)
const typeset=require(root+'/typeset.cjs')
function number(n){
 if(!Number.isFinite(n))throw TypeError('Expected a finite coordinate')
 return n
}
function pair(p){
 if(!Array.isArray(p)||p.length!==2)throw TypeError('Expected two coordinates')
 return [number(p[0]),number(p[1])]
}
function anchors(source,{phase=0,origin=[0,0],up=false,scale=1}={}){
 const [x,y]=pair(origin)
 if(number(scale)<=0)throw RangeError('Scale must be positive')
 const data=sdk.sampleDrawing(source,phase).observations
 function get(id){
  const node=data.nodes?.find(n=>n.id===id)
  const site=data.sites?.find(n=>n.id===id)
  const object=data.objects?.[id]
  let p=node?.at??(site&&[site.x,site.y])??data.anchors?.[id]??data.signals?.[id]
  if(object?.flat&&object.points?.length===1)p=object.points[0].slice(0,2)
  if(!p)throw Error('Missing planar anchor '+id)
  const [u,v]=pair(p)
  return [number(x+u*scale),number(y+(up?-v:v)*scale)]
 }
 function local(screen){
  const [u,v]=pair(screen)
  return [number((u-x)/scale),number((v-y)/(up?-scale:scale))]
 }
 return {get,local,data}
}
function color(c){
 if(!/^#[\da-f]{6}$/i.test(c)||typeof c!=='string')throw TypeError('Use #rrggbb')
 return c
}
function compose({width=320,height=220,ink='#ffffff',em=16,clip,items}){
 if(!Array.isArray(items)||!items.length||items.length>128)throw RangeError('Use 1 to 128 items')
 const lines=[`scene(${number(width)},${number(height)},1)`],warnings=[]
 if(items.some(i=>i.vector))lines.push('load(rig)')
 if(items.some(i=>i.reading!=null))lines.push('load(readout)')
 if(clip){
  if(!Array.isArray(clip)||clip.length!==4||clip[2]<=0||clip[3]<=0)throw RangeError('Use x,y,width,height')
  lines.push('box=clip()',`rect(${clip.map(number)},#ffffff)`,'end()','crop(box)')
 }
 for(const [index,item] of items.entries()){
  const [x,y]=pair(item.at),c=color(item.ink??ink),size=number(item.em??em)
  if(size<=0||size>120)throw RangeError('Use 0 < em <= 120')
  const point=`point(${x},${y})`
  if(['vector','text','tex','reading'].filter(k=>item[k]!=null).length!==1)throw Error('Specify one item kind')
  if(item.vector){
   const [u,v]=pair(item.vector),s=number(item.scale??1)
   lines.push(`vectorAt(${point},${number(s*u)},${number(-s*v)},${c})`)
  }else if(item.reading!=null){
   const {from,to=from,whole=1,places=2}=item.reading
   if(!Number.isInteger(whole)||!Number.isInteger(places)||whole<1||places<0||whole+places>9)
    throw RangeError('Use one to nine digits including at least one whole digit')
   lines.push(`reading(mix(${number(from)},${number(to)},t),${whole},${places},${point},${size},${c})`)
  }else{
   const value=item.text??item.tex
   if(typeof value!=='string'||value.length>512||/["\r]/.test(value))throw Error('Invalid label')
   const rows=value.split('\n')
   if(rows.length>6)throw RangeError('Use up to six lines')
   let baseline=y
   for(const row of rows){
    if(item.text!=null&&/[\\{}$%#&_~^]/.test(row))throw Error('Use tex for special symbols')
    let tex=item.text!=null?'\\text{'+row+'}':row
    let glyph
    try{glyph=typeset(tex)}catch(err){
     if(item.fallback!=='?')throw err
     warnings.push({index,message:err.message})
     glyph=typeset(tex='?')
    }
    const center=baseline+(glyph.depth-glyph.ascent)*size/2
    lines.push(`tex("${tex}",${x},${center},${size},${c})`)
    baseline+=Math.max(1.35,glyph.height+.4)*size
   }
  }
 }
 if(clip)lines.push('end()')
 const source=lines.join('\n')
 sdk.sampleDrawing(source,0)
 return {source,warnings}
}
function edit(source,patch){
 try{return {source:sdk.editDrawing(source,patch)}}
 catch(err){
  const ranges=[]
  if(err.code!=='INTENT_STALE'){
   let fields
   try{fields=sdk.inspectDrawing(source,{details:true}).inputs||[]}
   catch{return {code:err.code,message:err.message,ranges,remedy:'Run diagnoseDrawing on the original source first.'}}
   for(const change of Array.isArray(patch?.changes)?patch.changes:[patch]){
    if(!change)continue
    for(const f of fields)if(f.target===change.target&&
     (change.occurrence==null||change.occurrence===f.occurrence)&&
     JSON.stringify(f.path)===JSON.stringify(change.path))ranges.push(f.span)
   }
  }
  return {code:err.code,message:err.message,ranges,remedy:ranges.length?
   'Check the marked inputs and their bounds. Supply occurrence for repeated calls.':
   'Inspect the current source again before editing.'}
 }
}
module.exports={anchors,compose,edit}
