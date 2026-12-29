'use strict'
const evaluate=require('./scene-values.cjs')
// The browser receives arithmetic and bindings only, never the source parser.
function machine(code,controls,ops){
 const regs=[0],read=v=>typeof v==='object'?regs[v.r]:v
 function reset(){controls.forEach((c,i)=>regs[-1-i]=c.initial)}
 reset()
 function run(t){
  regs[0]=t
  for(let i=0;i<code.length;i++){
   const [op,args]=code[i],result=ops(op,args.map(read))
   if(typeof result==='string'?result.length>8192:!Number.isFinite(result))throw RangeError('Invalid scene result in '+op)
   regs[i+1]=result
  }
 }
 return {run,read,regs,reset}
}
// The clock may change every frame while controls and camera stay fixed.
// Replay the full program only when an input other than time changes.
function scheduled(code,controls,ops){
 const regs=[0],read=v=>typeof v==='object'?regs[v.r]:v
 const dynamic=new Set([0]),all=[],clock=[]
 let prior
 code.forEach(([op,args],i)=>{
  const instruction={op,args,r:i+1}
  all.push(instruction)
  if(args.some(v=>dynamic.has(v?.r))){
   clock.push(instruction)
   dynamic.add(i+1)
  }
 })
 function reset(){controls.forEach((c,i)=>regs[-1-i]=c.initial)}
 reset()
 function run(t){
  const full=!prior||controls.some((_,i)=>prior[i]!==regs[-1-i])
  if(full)prior=controls.map((_,i)=>regs[-1-i])
  regs[0]=t
  for(const {op,args,r} of full?all:clock){
   // Numeric binary operations dominate sampled curves during a drag.
   let result
   switch(op){
    case '+':result=read(args[0])+read(args[1]);break
    case '-':result=read(args[0])-read(args[1]);break
    case '*':result=read(args[0])*read(args[1]);break
    case '/':result=read(args[0])/read(args[1]);break
    default:result=ops(op,args.map(read))
   }
   if(typeof result==='string'?result.length>8192:!Number.isFinite(result))throw RangeError('Invalid scene result in '+op)
   regs[r]=result
  }
 }
 return {run,read,regs,reset,dynamic,size:clock.length,snapshot:()=>Object.fromEntries([...dynamic].map(i=>[i,regs[i]]))}
}
function play(spec,create,ops){
 const root=document.currentScript.ownerSVGElement
 const vm=create(spec.code,spec.controls,ops)
 const nodes=root.querySelectorAll('[data-bind]')
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 let last=spec.poster,grab
 const update=t=>{
  last=t
  vm.run(t)
  for(const [index,key,v] of spec.bindings){
   const el=nodes[index],s=String(vm.read(v))
   if(key==='opacity'&&el.localName==='use'&&(s==='0')!==(el.getAttribute('display')==='none')){
    if(s==='0')el.setAttribute('display','none')
    else el.removeAttribute('display')
   }
   if(el.getAttribute(key)!==s)el.setAttribute(key,s)
  }
 }
 const coordinate=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(root.getScreenCTM().inverse())[grab.axis]
 root.addEventListener('pointerdown',e=>{
  const hit=e.target.closest('[data-control]')
  if(!hit||!e.isPrimary||e.button!==0)return
  const i=+hit.getAttribute('data-control')
  grab={axis:hit.getAttribute('data-axis'),id:e.pointerId,i,initial:vm.regs[-1-i]}
  grab.start=coordinate(e)
  root.setPointerCapture(e.pointerId)
 })
 root.addEventListener('pointermove',e=>{
  if(grab?.id!==e.pointerId)return
  const {lo,hi}=spec.controls[grab.i]
  vm.regs[-1-grab.i]=Math.max(lo,Math.min(hi,grab.initial+coordinate(e)-grab.start))
  update(last)
 })
 root.addEventListener('lostpointercapture',()=>grab=null)
 function reset(){grab=null;vm.reset();update(last)}
 root.addEventListener('dblclick',e=>{if(e.target.closest('[data-control]'))reset()})
 root.addEventListener('keydown',e=>{if(e.key==='Home')reset()})
 const start=performance.now()
 function frame(ms){
  const elapsed=spec.start+Math.max(0,ms-start)/1000
  update(spec.once?Math.min(spec.seconds,elapsed):elapsed%spec.seconds)
  if(root.isConnected&&(!spec.once||elapsed<spec.seconds))requestAnimationFrame(frame)
 }
 if(!reduce&&spec.bindings.length)requestAnimationFrame(frame)
}
module.exports=function renderer(spec,design){
 const {width,height,seconds,controls,code,poster,once}=spec
 const {cycle,measured}=require('./scene-tracks.cjs')
 const stable=require('./scene-arithmetic.cjs')
 const arithmetic=spec.scheduled?stable(evaluate):evaluate
 const base=spec.tables?.length?measured(arithmetic,spec.tables):arithmetic
 const rawSpatial=require('./scene-space.cjs')
 const network=spec.space?.layers.some(m=>m.links)&&require('./scene-links.cjs')
 const ordinary=network?network(rawSpatial):rawSpatial
 const layers=spec.space?.layers.some(m=>m.particles||m.world)&&require('./scene-particles.cjs')
 const spatial=layers?layers(ordinary):ordinary
 const baseSource=network?'('+network+')('+rawSpatial+')':ordinary
 const spatialSource=layers?'('+layers+')('+baseSource+')':baseSource
 const ops=spec.space?spatial(base,spec.space,spec.scheduled?arithmetic:Math):base
 const create=spec.queryOnly||spec.scheduled?require('./scene-kernel.cjs'):spec.space?scheduled:machine
 const vm=create(code,controls,ops)
 function result(t,format){
  const live=format==='interactive-svg',movie=format==='animated-svg'
  let cached=false
  const bindings=[],frames=[]
  if(movie){
   const requested=spec.frameCount??Math.max(2,Math.ceil(seconds*24))
   const count=spec.space?Math.min(spec.space.layers.some(m=>m.cols||m.particles)?32:900,requested):requested
   if(count>900||count*(vm.size??code.length)>6000000)throw RangeError('Scene animation too large. Reduce duration or copies')
   for(let i=0;i<count;i++){
    vm.run(i*seconds/(once?count-1:count))
    frames.push(vm.snapshot?vm.snapshot():vm.regs.slice())
   }
  }
  vm.run(t)
  // All tracks share the same sampled clock. Collapse holds without
  // changing their time span or rounding coordinates.
  function track(values){
   const times=[],unique=[]
   values.forEach((v,i)=>{
    if(!i||v!==values[i-1]){
     times.push(i/values.length)
     unique.push(v)
    }
   })
   const plain=' values="'+values.join(';')+'"'
   const short=' keyTimes="'+times.join(';')+'" values="'+unique.join(';')+'"'
   return short.length<plain.length?short:plain
  }
  function valueAt(v,frame){
   if(typeof v!=='object'||v.r<0||frame[v.r]===undefined)return vm.read(v)
   return v.cell===undefined?frame[v.r]:frame[v.r][v.cell]
  }
  let index=0,bytes=0
  function encode({tag,attrs,children,glyph,layer}){
   if(layer!==undefined){
    const {gain}=spec.space.layers[layer]
    const rows=ops.layer(layer,vm.read(gain))
    // Share recurring poses. A single visibility track per pose avoids
    // thousands of independently scheduled geometry and paint animations.
    if(movie&&gain?.r>=0&&vm.dynamic.has(gain.r)){
     const values=frames.map(f=>valueAt(gain,f)),unique=[...new Set(values)]
     const styles=new Map()
     const groups=unique.map((value,i)=>{
      const paths=ops.layer(layer,value).map(({z,d,...paint})=>{
       const rule=Object.entries(paint).map(([k,v])=>k+':'+v).join(';')
       if(!styles.has(rule))styles.set(rule,'ddL'+layer+'c'+styles.size)
       const item='<path class="'+styles.get(rule)+'" d="'+d+'"/>'
       bytes+=item.length
       if(bytes>12000000)throw RangeError('Scene SVG exceeds output limit')
       return item
      })
      const display=values.map(v=>v===value?'inline':'none')
      const timing=' calcMode="discrete" dur="'+seconds+'s" '+(once?'fill="freeze"':'repeatCount="indefinite"')
      return '<g display="'+display[0]+'"><animate attributeName="display"'+timing+track(display)+'/>'+paths.join('')+'</g>'
     })
     const css=Array.from(styles,([rule,key])=>'.'+key+'{'+rule+'}').join('')
     bytes+=css.length
     return '<style>'+css+'</style>'+groups.join('')
    }
    const paths=rows.map(({z,...row})=>{
     const attrs=Object.entries(row).map(([key,v])=>' '+key+'="'+v+'"').join('')
     bytes+=attrs.length
     if(bytes>12000000)throw RangeError('Scene SVG exceeds output limit')
     return '<path'+attrs+'></path>'
    })
    return '<g'+(live?' data-layer="'+layer+'"':'')+'>'+paths.join('')+'</g>'
   }
   let head=live&&(attrs['data-hover']!==undefined||attrs['data-action']!==undefined||attrs['data-control']!==undefined||attrs['data-span']!==undefined)?' pointer-events="visiblePainted"':'',motion='',bound=false
   if(live&&spec.scheduled&&(!spec.space||spec.cameraHandles)&&attrs['data-control']!==undefined){
    const c=controls[attrs['data-control']]
    head+=' tabindex="0" role="slider" aria-label="'+c.id+'" aria-valuemin="'+c.lo+'" aria-valuemax="'+c.hi+'" aria-valuenow="'+c.initial+'"'
   }
   // Hidden instances still affect the bounds of a composited group.
   if(tag==='use'&&vm.read(attrs.opacity)===0)head+=' display="none"'
   for(const [key,v] of Object.entries(attrs)){
    if(!live&&(key==='data-hover'||key==='data-held'))continue
    if(!live&&attrs['data-action']!==undefined&&['data-action','data-next','aria-label','role','tabindex'].includes(key))continue
    if(key==='data-cache'){if(!live)continue;cached=true}
    if(!live&&spec.space&&['aria-label','role','tabindex'].includes(key))continue
    if(!live&&['data-control','data-span','data-axis','data-gain','data-ox','data-oy','data-dx','data-dy','cursor'].includes(key))continue
    head+=' '+key+'="'+vm.read(v)+'"'
    if(typeof v!=='object')continue
    if(live){bound=true;bindings.push([index,key,v])}
    if(movie){
     const values=frames.map(frame=>valueAt(v,frame))
     if(values.every(x=>x===values[0]))continue
     const timing=' calcMode="discrete" dur="'+seconds+'s" '+(once?'fill="freeze"':'repeatCount="indefinite"')
     if(tag==='use'&&key==='opacity'&&values.includes(0))motion+='<animate attributeName="display"'+timing+track(values.map(v=>v===0?'none':'inline'))+'/>'
     if(key==='transform'){
      // SVG transforms require typed animations. Compose in local frame order.
      const [,args]=code[v.r-1]
      const component=(i,f)=>valueAt(args[i],f)
      for(const [kind,ids] of [['translate',[0,1]],['rotate',[2]],['scale',[3]]]){
       const parts=frames.map(f=>ids.map(i=>component(i,f)).join(' '))
       motion+='<animateTransform attributeName="transform" type="'+kind+'" additive="'+(kind==='translate'?'replace':'sum')+'"'+timing+track(parts)+'/>'
      }
     }else motion+='<animate attributeName="'+key+'"'+timing+track(values)+'/>'
    }
   }
   if(bound)head+=' data-bind="'+index+++'"'
   bytes+=head.length+motion.length+(glyph?.length||0)
   if(bytes>12000000)throw RangeError('Scene SVG exceeds output limit')
   return '<'+tag+head+'>'+motion+(glyph||'')+(children||[]).map(encode).join('')+'</'+tag+'>'
  }
  const body='<defs>'+spec.defs.map(encode).join('')+'</defs>'+(live?'<g pointer-events="none">':'<g>')+spec.root.map(encode).join('')+'</g>'
  const follow=controls.some(c=>c.follow!==undefined)
  const player=spec.space&&!spec.cameraHandles?require('./scene-interaction.cjs'):spec.cyclic?cycle:follow?require('./scene-handles.cjs'):spec.scheduled?require('./scene-handles-v1.cjs'):play
  const maths=spec.scheduled?'('+stable+')('+evaluate+')':evaluate
  const basic=base===arithmetic?maths:'('+measured+')('+maths+','+JSON.stringify(spec.tables)+')'
  // The projected basis must agree with the poster in other JS engines.
  const trig=spec.scheduled?(base===arithmetic?',ops':','+maths):''
  const boost=live&&spec.accelerated&&!network
  const projector=spec.scheduled?ordinary:spatial.player(false)
  const accelerator=spec.accelerated==='worker'?require('./scene-fast.cjs'):require('./scene-fast-v1.cjs')
  const fast=boost&&spec.space?'('+accelerator+')('+projector+')':''
  const optimized=layers?'('+layers+')('+fast+')':fast
  const runtime=boost&&spec.space
   ?'(ops=>('+optimized+')(ops,'+JSON.stringify(spec.space)+trig+'))('+basic+')'
   :!spec.space?basic:spec.scheduled
   ?'(ops=>('+spatialSource+')(ops,'+JSON.stringify(spec.space)+trig+'))('+basic+')'
   :'('+spatial.player(false)+')('+basic+','+JSON.stringify(spec.space)+')'
  const space=spec.space?{orbit:spec.space.orbit,layers:spec.space.layers.map(({gain})=>({gain}))}:undefined
  const program={seconds,controls,code,bindings,poster,start:spec.start,once,space}
  if(live&&spec.scheduled)Object.assign(program,require('./scene-plan.cjs').paintCode(program))
  if(boost)Object.assign(program,require('./scene-plan.cjs').compact(program))
  function serializeProgram(){
   if(!spec.scheduled)return JSON.stringify(program,spec.space?(k,v)=>k==='type'?undefined:v:null)
   // This is a JS literal in the player. Preserve atan2's negative branch
   // even on browsers without JSON.rawJSON. Never substitute authored text.
   let marker='\0-negative-zero'
   let changed,collision,out
   do{
    changed=collision=false
    out=JSON.stringify(program,(k,v)=>{
     if(k==='type')return undefined
     if(v===marker||k===marker)collision=true
     if(Object.is(v,-0)){changed=true;return marker}
     return v
    })
    if(!changed)return out
    if(!collision)return out.replaceAll(JSON.stringify(marker),'-0')
    marker+='-'
   }while(collision)
  }
  const engine=boost&&create===machine?scheduled:create
  // Extend the serialized player at the end of its lexical scope. Keep the
  // byte stream of old, action-free revisions unchanged.
  const executable=live&&spec.actions?String(player).trimEnd().slice(0,-1)+';('+require('./scene-actions.cjs')+')(root,vm,spec,change,reset,()=>time)\n}':player
  const script=live?'<script><![CDATA[;('+executable+')('+serializeProgram()+','+engine+','+runtime+(follow?','+require('./scene-response.cjs'):'')+');'+(cached?'('+require('./scene-cache.cjs')+')(document.currentScript.ownerSVGElement);':'')+']]></script>':''
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" tabindex="0" style="touch-action:none"><title>Scene</title>'+body+script+'</svg>'
  if(svg.length>12000000)throw RangeError('Scene SVG exceeds output limit')
  const map=(obj,f)=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,f(v)]))
  return {svg,id:'scene',title:'Scene',observations:{time:t,anchors:map(spec.anchors,p=>p.map(vm.read)),signals:map(spec.signals,v=>Array.isArray(v)?v.map(vm.read):vm.read(v))}}
 }
 function query(time=0,inputs={}){
  if(!Number.isFinite(time)||time<0||time>seconds)throw RangeError('Time must be between 0 and '+seconds+' seconds')
  if(!inputs||typeof inputs!=='object'||Array.isArray(inputs))throw TypeError('Expected named numeric inputs')
  vm.reset()
  for(const [key,value] of Object.entries(inputs)){
   const i=controls.findIndex(d=>d.id===key)
   if(i<0)throw TypeError('Unknown input '+key)
   const {lo,hi}=controls[i]
   if(!Number.isFinite(value)||value<lo||value>hi)throw RangeError(key+' must be in ['+lo+','+hi+']')
   if(controls[i].discrete&&!Number.isSafeInteger(value))throw RangeError(key+' needs an integer step')
   vm.regs[-1-i]=value
  }
  const valueAt=i=>vm.regs[-1-i]
  controls.forEach(({region,other,id},i)=>{
   if(!region)return
   const [cx,cy,r,gap]=region,x=valueAt(i),y=valueAt(other)
   if(Math.hypot(x-cx,y-cy)>r)throw RangeError(id+' outside handle disk')
   if(gap&&controls.some((c,j)=>c.region&&j!==i&&Math.hypot(x-valueAt(j),y-valueAt(c.other))<gap))
    throw RangeError(id+' violates minimum distance '+gap)
  })
  if(controls.some(c=>c.follow!==undefined))require('./scene-response.cjs')(vm.regs,controls,[],time,false)
  vm.run(time)
  return Object.fromEntries(Object.entries(spec.signals).map(([name,value])=>{
   const result=Array.isArray(value)?value.map(vm.read):vm.read(value)
   return [name,result===0?0:result]
  }))
 }
 return {query,seconds,moving:true,sample:phase=>result(seconds*phase,'static-svg'),render:format=>result(format==='animated-svg'?0:poster,format)}
}

// Recreate the previous serialized pointer handler only for hash-checked recovery.
module.exports.formerPointer=function(svg){
 const newer=`  if(axis==='angle'){
   const d=p-prev
   change(i,vm.regs[-1-i]+gain*Math.atan2(Math.sin(d),Math.cos(d)))
  }else{
   grab.origin??=prev
   grab.value??=vm.regs[-1-i]
   change(i,grab.value+gain*(p-grab.origin))
  }`
 return svg.replace(newer,`  let d=p-prev
  if(axis==='angle')d=Math.atan2(Math.sin(d),Math.cos(d))
  change(i,vm.regs[-1-i]+gain*d)`)
}

// Keep old serialized paint scheduling recoverable without shipping it in new SVGs.
module.exports.formerCache=function(svg){
 return svg.replace(String(require('./scene-cache.cjs')),()=>String(require('./scene-cache-v1.cjs')))
}
