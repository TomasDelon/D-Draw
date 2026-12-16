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
 const ops=spec.tables?.length?measured(evaluate,spec.tables):evaluate
 const vm=machine(code,controls,ops)
 function result(t,format){
  const live=format==='interactive-svg',movie=format==='animated-svg'
  const bindings=[],frames=[]
  if(movie){
   const count=Math.max(2,Math.ceil(seconds*24))
   if(count>900||count*code.length>6000000)throw RangeError('Scene animation too large. Reduce duration or copies')
   for(let i=0;i<count;i++){
    vm.run(i*seconds/(once?count-1:count))
    frames.push(vm.regs.slice())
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
  let index=0,bytes=0
  function encode({tag,attrs,children,glyph}){
   let head=live&&(attrs['data-control']!==undefined||attrs['data-span']!==undefined)?' pointer-events="visiblePainted"':'',motion='',bound=false
   // Hidden instances still affect the bounds of a composited group.
   if(tag==='use'&&vm.read(attrs.opacity)===0)head+=' display="none"'
   for(const [key,v] of Object.entries(attrs)){
    if(!live&&['data-control','data-span','data-axis','cursor'].includes(key))continue
    head+=' '+key+'="'+vm.read(v)+'"'
    if(typeof v!=='object')continue
    if(live){bound=true;bindings.push([index,key,v])}
    if(movie){
     const values=frames.map(frame=>v.r<0?vm.read(v):frame[v.r])
     if(values.every(x=>x===values[0]))continue
     const timing=' calcMode="discrete" dur="'+seconds+'s" '+(once?'fill="freeze"':'repeatCount="indefinite"')
     if(tag==='use'&&key==='opacity'&&values.includes(0))motion+='<animate attributeName="display"'+timing+track(values.map(v=>v===0?'none':'inline'))+'/>'
     if(key==='transform'){
      // SVG transforms require typed animations. Compose in local frame order.
      const [,args]=code[v.r-1]
      const component=(i,f)=>typeof args[i]==='object'&&args[i].r>=0?f[args[i].r]:vm.read(args[i])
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
  const player=spec.cyclic?cycle:play
  const evaluator=ops===evaluate?evaluate:'('+measured+')('+evaluate+','+JSON.stringify(spec.tables)+')'
  const script=live?'<script><![CDATA[;('+player+')('+JSON.stringify({seconds,controls,code,bindings,poster,start:spec.start,once})+','+machine+','+evaluator+');]]></script>':''
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'" tabindex="0" style="touch-action:none"><title>Scene</title>'+body+script+'</svg>'
  const map=(obj,f)=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,f(v)]))
  return {svg,id:'scene',title:'Scene',observations:{time:t,anchors:map(spec.anchors,p=>p.map(vm.read)),signals:map(spec.signals,vm.read)}}
 }
 return {seconds,moving:true,sample:phase=>result(seconds*phase,'static-svg'),render:format=>result(format==='animated-svg'?0:poster,format)}
}
